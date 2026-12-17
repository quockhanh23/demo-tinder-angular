import {Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {forkJoin, of, Subscription, switchMap} from "rxjs";
import {WebSocketService} from "../../services/web-socket.service";
import {ConversationService} from "../../services/conversation.service";
import {MatchesService} from "../../services/matches.service";
import {AuthService} from "../../services/auth.service";
import {ChatMessage} from "../../models/chat-message";
import {User} from "../../models/user";
import {ToastrService} from "ngx-toastr";
import {DEFAULT_AVATAR} from "../../common/utils";

// 1 dòng trong danh sách bên trái
interface ChatItem {
  user: User;
  idConversation: number;
  unread: number;
}

const PAGE_SIZE = 20;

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

  private selectedUserId = 0; // lấy từ URL /chat/:id
  private subs: Subscription[] = [];

  constructor(private route: ActivatedRoute,
              private router: Router,
              private ws: WebSocketService,
              private conversationService: ConversationService,
              private matchesService: MatchesService,
              private auth: AuthService,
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
      })
    );
  }

  ngOnDestroy(): void {
    this.subs.forEach(s => s.unsubscribe());
  }

  // Lấy danh sách match, mỗi người kèm id cuộc trò chuyện và số tin chưa đọc
  private loadItems() {
    this.matchesService.matches(this.me).pipe(
      switchMap(rs => rs.content.length === 0 ? of([]) : forkJoin(
        rs.content.map(user => this.conversationService.getOrCreate(this.me, Number(user.id)).pipe(
          switchMap(conv => this.conversationService.countUnread(conv.id, this.me).pipe(
            switchMap(c => of({user, idConversation: conv.id, unread: c.unread}))
          ))
        ))
      ))
    ).subscribe(items => {
      this.items = items;
      this.openSelected();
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
    this.loadPage(0);
    this.markSeen();
  }

  // Backend trả tin mới nhất trước -> đảo lại để hiển thị từ cũ đến mới
  private loadPage(page: number) {
    const item = this.current;
    if (!item) return;
    this.conversationService.getChatByConversation(item.idConversation, page, PAGE_SIZE).subscribe(rs => {
      if (item !== this.current) return; // đã chuyển sang cuộc trò chuyện khác
      const older = rs.content.slice().reverse()
        .filter(m => !this.messages.some(x => x.id === m.id)); // tránh trùng
      this.messages = older.concat(this.messages);
      this.page = page;
      this.totalPages = rs.page.totalPages;
      if (page === 0) this.scrollToBottom();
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
      this.messages.push(msg);
      this.scrollToBottom();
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
    this.conversationService.markSeen(this.current.idConversation, this.me).subscribe();
  }

  isMine(m: ChatMessage): boolean {
    return m.senderId === this.me;
  }

  private scrollToBottom() {
    // Đợi Angular vẽ xong tin nhắn rồi mới cuộn
    setTimeout(() => {
      const box = this.messageBox?.nativeElement;
      if (box) box.scrollTop = box.scrollHeight;
    });
  }
}
