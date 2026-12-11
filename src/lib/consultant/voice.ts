export type VoiceTransport = "openai_webrtc" | "elevenlabs_webrtc";

export type VoiceSessionResponse =
  | { transport: "openai_webrtc"; session_id: string; sdp: string }
  | {
      transport: "elevenlabs_webrtc";
      session_id: string;
      conversation_token: string;
      conversation_id?: string | null;
      dynamic_variables: Record<string, string | number | boolean>;
    };

export type InterviewTranscriptTurn = {
  itemId: string;
  speaker: "participant" | "interviewer";
  text: string;
  provider?: "openai_live" | "elevenlabs";
  voiceSessionId?: string;
  occurredAtMs?: number;
};

export type CreateVoiceSession = (
  token: string,
  sdp?: string,
) => Promise<VoiceSessionResponse>;
