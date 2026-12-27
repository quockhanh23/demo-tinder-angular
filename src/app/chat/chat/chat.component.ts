import {Component, ElementRef, OnDestroy, OnInit, ViewChild} from '@angular/core';
import {ActivatedRoute, Router} from "@angular/router";
import {interval, Subscription} from "rxjs";
import {WebSocketService} from "../../services/web-socket.service";
import {ConversationService} from "../../services/conversation.service";
import {UserService} from "../../services/user.service";
import {UnreadService} from "../../services/unread.service";
import {OutboxService} from "../../services/outbox.service";
import {AuthService} from "../../services/auth.service";
import {ChatMessage} from "../../models/chat-message";
import {ChatItem} from "../../models/chat-item";
import {ToastrService} from "ngx-toastr";
import {DEFAULT_AVATAR, errorMsg} from "../../common/utils";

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

  unavailable = false; // người trên URL không có trong danh sách (chưa match, đã bỏ match, bị khoá...)

  loaded = false; // đã tải xong danh sách lần đầu
  private selectedUserId = 0; // lấy từ URL /chat/:id
  private subs: Subscription[] = [];
  private itemsSub?: Subscription;
  private loadVersion = 0; // tăng khi tải lại từ đầu, để bỏ qua các trang cũ đang tải dở

  constructor(private route: ActivatedRoute,
              private router: Router,
              private ws: WebSocketService,
              private conversationService: ConversationService,
              private userService: UserService,
              private auth: AuthService,
              private unread: UnreadService,
              private outbox: OutboxService,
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

  trackMessage(index: number, m: ChatMessage) {
    return m.id;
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
      this.outbox.draft$.subscribe(() => this.restoreDraft()), // tin gửi thất bại -> trả về ô nhập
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
    this.itemsSub?.unsubscribe();
  }

  // Lấy danh sách người đã match, mỗi người kèm id cuộc trò chuyện và số tin chưa đọc
  private loadItems() {
    this.itemsSub?.unsubscribe(); // tải lại liên tiếp thì chỉ lấy kết quả mới nhất
    this.itemsSub = this.conversationService.chatList().subscribe({
      next: items => {
        this.items = items;
        this.loaded = true;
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
    this.unavailable = this.loaded && this.selectedUserId !== 0 && !item && this.current?.user.id !== this.selectedUserId;
    if (this.unavailable) this.current = undefined;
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
    this.restoreDraft();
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
    const message: ChatMessage = {
      idConversation: this.current.idConversation,
      senderId: this.me,
      content: this.content.trim()
    };
    if (this.ws.sendMessage(message)) {
      this.outbox.sent(message, Number(this.current.user.id), Math.max(0, ...this.messages.map(m => Number(m.id))));
      this.content = '';
    } else {
      this.toastr.error('Mất kết nối tới server, đang thử kết nối lại...');
    }
  }

  // Tin gửi thất bại của cuộc trò chuyện đang mở: đưa nội dung về ô nhập để khỏi phải gõ lại
  private restoreDraft() {
    if (!this.current) return;
    this.content = [this.outbox.takeDraft(this.current.idConversation), this.content].filter(x => x).join(' ');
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
    this.conversationService.markSeen(this.current.idConversation)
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
