export interface MessageContent {
    role: 'user' | 'model';
    parts: Array<{
        text: string;
    }>;
}
