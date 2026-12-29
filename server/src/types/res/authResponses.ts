export type UserCreationRes = {
failed: false;
user_id: string;
}

export type LoginRes = {
failed: false;
token: string;
user_id: string;
username: string;
}