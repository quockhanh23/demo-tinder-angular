export interface Report {
  id: number;
  idUserReport: number;
  reportUsername: string;
  idUserReported: number;
  reportedUsername: string;
  reason: string;
  status: string;   // PENDING / RESOLVED / REJECTED
  createdAt: string;
}
