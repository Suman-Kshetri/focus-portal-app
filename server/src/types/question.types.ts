import type { Types } from "mongoose";

export type VoteValue = 1 | -1;
/** 0 = the viewer has not voted. */
export type VoteState = VoteValue | 0;

export interface Viewer {
  id: string;
  role: "user" | "admin";
}

export interface PageResult<T> {
  items: T[];
  nextCursor: string | null;
}

/** Populated author as returned by `.populate('author', 'username firstName lastName profilePicture')`. */
export interface LeanAuthor {
  _id: Types.ObjectId;
  username: string;
  firstName: string;
  lastName: string;
  profilePicture: string;
}

export interface QuestionRecord {
  _id: Types.ObjectId;
  author: LeanAuthor | null;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  acceptedAnswer: Types.ObjectId | null;
  answersCount: number;
  votesScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnswerRecord {
  _id: Types.ObjectId;
  question: Types.ObjectId;
  author: LeanAuthor | null;
  body: string;
  votesScore: number;
  createdAt: Date;
  updatedAt: Date;
}

export interface AuthorDTO {
  id: string;
  username: string;
  fullName: string;
  avatar: string;
}

export interface QuestionDTO {
  id: string;
  title: string;
  body: string;
  tags: string[];
  images: string[];
  author: AuthorDTO | null;
  answersCount: number;
  votesScore: number;
  acceptedAnswerId: string | null;
  myVote: VoteState;
  createdAt: Date;
  updatedAt: Date;
}

export interface AnswerDTO {
  id: string;
  questionId: string;
  body: string;
  author: AuthorDTO | null;
  votesScore: number;
  isAccepted: boolean;
  myVote: VoteState;
  createdAt: Date;
  updatedAt: Date;
}
