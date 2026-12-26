export type Role = 'share' | 'listen';
export type AccountType = 'personal' | 'business';
export type Topic = 'trabaho' | 'pamilya' | 'pag-ibig' | 'pera' | 'pag-aaral' | 'iba pa';

export type Profile = {
  id: string;
  displayName: string;
  avatar: string;
  role: Role;
  accountType: AccountType;
  topic: Topic;
  countryCode: string;
  provinceCode: string | null;
  visible: boolean;
  idStatus: 'pending' | 'verified';
  /** Pribado, maliban kung business na pumiling ipakita. */
  address: string | null;
  showAddress: boolean;
};

export type Proximity = 'same_province' | 'same_country' | 'abroad';
export type Point = { latitude: number; longitude: number };

/** Ito lang ang nakikita ng ibang user. Walang province code, ID, o birthdate. */
export type PublicPin = {
  id: string;
  displayName: string;
  avatar: string;
  role: Role;
  accountType: AccountType;
  topic: Topic;
  proximity: Proximity;
  areaLabel: string;
  address: string | null;
  point: Point;
};

export type ChatRequest = {
  id: string;
  fromId: string;
  toId: string;
  status: 'pending' | 'accepted' | 'declined';
};

export type Message = { id: string; requestId: string; senderId: string; body: string; sentAt: number };
