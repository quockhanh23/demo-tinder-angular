import {User} from "./user";

// 1 dòng trong danh sách chat
export interface ChatItem {
  user: User;
  idConversation: number;
  unread: number;
}
