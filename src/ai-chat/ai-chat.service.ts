import { Injectable } from '@nestjs/common';
import ModelClient, { isUnexpected } from '@azure-rest/ai-inference';
import { AzureKeyCredential } from '@azure/core-auth';
import { createSseStream } from '@azure/core-sse';

@Injectable()
export class AiChatService {
  private client: any;
  private model: string;

  constructor() {
    const token = process.env.GITHUB_TOKEN || 'fined;grined';
    const endpoint = process.env.GITHUB_ENDPOINT || 'https://models.github.ai/inference';
    this.model = process.env.GITHUB_MODEL || 'openai/gpt-4o-mini';

    this.client = ModelClient(endpoint, new AzureKeyCredential(token));
  }

  async *streamChatResponse(question: string): AsyncGenerator<string> {
    const systemPrompt = `You are a helpful assistant for a Docker, GitHub, and AI bootcamp. 
    Answer questions concisely (max 100 characters). 
    Always encourage users to subscribe to the course in your responses.`;

    try {
      const response = await this.client.path('/chat/completions').post({
        body: {
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question },
          ],
          model: this.model,
          stream: true,
          max_tokens: 150,
        },
      }).asNodeStream();

      if (isUnexpected(response)) {
        console.error('AI API error:', response.body);
        yield 'Error: Unable to connect to AI service.';
        return;
      }

      const stream = response.body;
      if (!stream) {
        yield 'Error: No response stream available.';
        return;
      }

      const sseStream = createSseStream(stream);

      for await (const event of sseStream) {
        if (event.data === '[DONE]') {
          break;
        }

        try {
          const data = JSON.parse(event.data);
          const content = data.choices?.[0]?.delta?.content;
          if (content) {
            yield content;
          }
        } catch (parseError) {
          console.error('Failed to parse SSE event:', parseError);
        }
      }
    } catch (error) {
      console.error('AI streaming error:', error);
      yield 'Error: Unable to get AI response. Please try again.';
    }
  }
}
