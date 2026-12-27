import {Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {catchError, forkJoin, interval, of, Subscription, switchMap} from "rxjs";
import {WebSocketService} from "../../services/web-socket.service";
import {ConversationService} from "../../services/conversation.service";
import {MatchesService} from "../../services/matches.service";
import {UserService} from "../../services/user.service";
import {UnreadService} from "../../services/unread.service";
import {AuthService} from "../../services/auth.service";
import {ChatMessage} from "../../models/chat-message";
import {User} from "../../models/user";
import {ToastrService} from "ngx-toastr";
import {DEFAULT_AVATAR, errorMsg} from "../../common/utils";

// 1 dòng trong danh sách bên trái
interface ChatItem {
  user: User;
  idConversation: number;
  unread: number;
}

const PAGE_SIZE = 20;
const ONLINE_CHECK_MS = 15000; // hỏi lại trạng thái online mỗi 15 giây

@Component({
  selector: 'app-chat',
  templateUrl: './chat.component.html',
  styleUrls: ['./chat.component.css']
})
export class ChatComponent implements OnInit, OnDestroy {

  @ViewChild('messageBox') messageBox?: ElementRef<HTMLDivElement>;

  items: ChatItem[] = [];
  current?: ChatItem;
  messages: ChatMessage[] = [];
  search = '';
  content = '';
  page = 0;
  totalPages = 0;
  defaultAvatar = DEFAULT_AVATAR;
  online = false; // người đang chat có online không

  private selectedUserId = 0; // lấy từ URL /chat/:id
  private subs: Subscription[] = [];
  private loadVersion = 0; // tăng khi tải lại từ đầu, để bỏ qua các trang cũ đang tải dở

  constructor(private route: ActivatedRoute,
              private router: Router,
              private ws: WebSocketService,
              private conversationService: ConversationService,
              private matchesService: MatchesService,
              private userService: UserService,
              private auth: AuthService,
              private unread: UnreadService,
              private toastr: ToastrService) {
  }

  get me(): number {
    return this.auth.userId;
  }

  get filteredItems(): ChatItem[] {
    const text = this.search.trim().toLowerCase();
    return this.items.filter(i => (i.user.fullName || i.user.username || '').toLowerCase().includes(text));
  }

  get hasOlder(): boolean {
    return this.page + 1 < this.totalPages;
  }

  // Vị trí tin nhắn cuối cùng do mình gửi (để hiện "Đã gửi" / "Đã xem")
  get lastMineIndex(): number {
    for (let i = this.messages.length - 1; i >= 0; i--) {
      if (this.isMine(this.messages[i])) return i;
    }
    return -1;
  }

  ngOnInit(): void {
    this.loadItems();

    this.subs.push(
      this.route.paramMap.subscribe(params => {
        this.selectedUserId = Number(params.get('id'));
        this.openSelected();
      }),
      this.ws.messages$.subscribe(msg => this.onMessage(msg)),
      this.ws.matches$.subscribe(() => this.loadItems()), // có match mới -> thêm vào danh sách
      this.ws.seen$.subscribe(event => {
        // Người kia đã xem -> đổi trạng thái các tin mình gửi
        if (event.idConversation === this.current?.idConversation) {
          this.messages.filter(m => this.isMine(m)).forEach(m => m.status = 'SEEN');
        }
      }),
      this.ws.reconnected$.subscribe(() => {
        // Tin nhắn đến trong lúc mất kết nối không được đẩy lại -> tải bù
        this.loadItems();
        this.reloadMessages();
      }),
      interval(ONLINE_CHECK_MS).subscribe(() => this.checkOnline())
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  // Lấy danh sách match, mỗi người kèm id cuộc trò chuyện và số tin chưa đọc
  private loadItems() {
    this.matchesService.matches(this.me).pipe(
      switchMap(users => users.length === 0 ? of([]) : forkJoin(
        users.map(user => this.conversationService.getOrCreate(this.me, Number(user.id)).pipe(
          switchMap(conv => this.conversationService.countUnread(conv.id, this.me).pipe(
            switchMap(c => of({user, idConversation: conv.id, unread: c.unread} as ChatItem))
          )),
          catchError(() => of(null)) // 1 cuộc trò chuyện lỗi thì vẫn hiện các cuộc còn lại
        ))
      ))
    ).subscribe({
      next: (items: (ChatItem | null)[]) => {
        this.items = items.filter((i): i is ChatItem => i !== null);
        if (this.items.length < items.length && this.auth.isLoggedIn()) {
          this.toastr.warning('Một số cuộc trò chuyện không tải được, hãy tải lại trang');
        }
        this.openSelected();
      },
      error: err => this.toastr.error(errorMsg(err))
    });
  }

  select(item: ChatItem) {
    this.router.navigate(['/chat', item.user.id]);
  }

  // Mở cuộc trò chuyện của người trên URL
  private openSelected() {
    const item = this.items.find(i => i.user.id === this.selectedUserId);
    if (!item) return;
    if (item.idConversation === this.current?.idConversation) {
      // Danh sách vừa tải lại, vẫn là cuộc trò chuyện đang mở -> giữ nguyên tin nhắn
      item.unread = 0;
      this.current = item;
      return;
    }
    this.current = item;
    this.messages = [];
    this.content = ''; // tin đang gõ dở là của người trước, không gửi nhầm sang người này
    this.online = false;
    this.loadPage(0);
    this.markSeen();
    this.checkOnline();
  }

  private checkOnline() {
    const item = this.current;
    if (!item) return;
    this.userService.isOnline(Number(item.user.id)).subscribe(rs => {
      if (item === this.current) this.online = rs.online;
    });
  }

  // Backend trả tin mới nhất trước -> đảo lại để hiển thị từ cũ đến mới
  private loadPage(page: number) {
    const item = this.current;
    if (!item) return;
    const version = this.loadVersion;
    this.conversationService.getChatByConversation(item.idConversation, page, PAGE_SIZE).subscribe(rs => {
      // Đã chuyển sang cuộc trò chuyện khác hoặc đã tải lại từ đầu
      if (item.idConversation !== this.current?.idConversation || version !== this.loadVersion) return;
      const older = rs.content.slice().reverse()
        .filter(m => !this.messages.some(x => x.id === m.id)); // tránh trùng
      const box = this.messageBox?.nativeElement;
      const fromBottom = box ? box.scrollHeight - box.scrollTop : 0;
      this.messages = older.concat(this.messages);
      this.page = page;
      this.totalPages = rs.page.totalPages;
      if (page === 0) {
        this.scrollToBottom();
      } else {
        // Tin cũ chèn lên trên: giữ nguyên khoảng cách tới đáy để tin đang đọc không bị nhảy chỗ
        setTimeout(() => {
          if (box) box.scrollTop = box.scrollHeight - fromBottom;
        });
      }
    });
  }

  // Tải lại các tin mới nhất của cuộc trò chuyện đang mở (sau khi nối lại WebSocket)
  private reloadMessages() {
    const item = this.current;
    if (!item) return;
    const version = ++this.loadVersion;
    this.conversationService.getChatByConversation(item.idConversation, 0, PAGE_SIZE).subscribe(rs => {
      if (item.idConversation !== this.current?.idConversation || version !== this.loadVersion) return;
      const latest = rs.content.slice().reverse();
      const lastId = latest.length ? Number(latest[latest.length - 1].id) : 0;
      // Giữ lại tin vừa đến qua WebSocket trong lúc chờ response
      this.messages = latest.concat(this.messages.filter(m => Number(m.id) > lastId));
      this.page = 0;
      this.totalPages = rs.page.totalPages;
      this.scrollToBottom();
      this.markSeen();
    });
  }

  loadOlder() {
    this.loadPage(this.page + 1);
  }

  send() {
    if (!this.content.trim() || !this.current) return;
    // Backend lưu rồi gửi lại cho cả 2 người qua WebSocket -> không cần tự thêm vào danh sách
    const sent = this.ws.sendMessage({
      idConversation: this.current.idConversation,
      senderId: this.me,
      content: this.content.trim()
    });
    if (sent) {
      this.content = '';
    } else {
      this.toastr.error('Mất kết nối tới server, đang thử kết nối lại...');
    }
  }

  private onMessage(msg: ChatMessage) {
    if (msg.idConversation === this.current?.idConversation) {
      if (this.messages.some(m => m.id === msg.id)) return; // đã có từ lần tải lịch sử
      // Đang kéo lên đọc tin cũ thì không kéo xuống cuối (trừ khi chính mình vừa gửi)
      const follow = this.isMine(msg) || this.isNearBottom();
      this.messages.push(msg);
      if (follow) this.scrollToBottom();
      if (!this.isMine(msg)) this.markSeen(); // đang mở chat thì coi như đã xem
    } else if (!this.isMine(msg)) {
      const item = this.items.find(i => i.idConversation === msg.idConversation);
      if (item) {
        item.unread++;
      } else {
        this.loadItems(); // cuộc trò chuyện chưa có trong danh sách
      }
    }
  }

  private markSeen() {
    if (!this.current) return;
    this.current.unread = 0;
    this.conversationService.markSeen(this.current.idConversation, this.me)
      .subscribe(() => this.unread.refresh());
  }

  isMine(m: ChatMessage): boolean {
    return m.senderId === this.me;
  }

  private isNearBottom(): boolean {
    const box = this.messageBox?.nativeElement;
    return !box || box.scrollHeight - box.scrollTop - box.clientHeight < 120;
  }

  private scrollToBottom() {
    // Đợi Angular vẽ xong tin nhắn rồi mới cuộn
    setTimeout(() => {
      const box = this.messageBox?.nativeElement;
      if (box) box.scrollTop = box.scrollHeight;
    });
  }
}
