export interface Invitation {
  id: string;
  email: string;
  role: string | null;
  status: string;
  expiresAt: Date | string;
  createdAt: Date | string;
  user: {
    id: string;
    name: string;
    email: string;
  };
}
