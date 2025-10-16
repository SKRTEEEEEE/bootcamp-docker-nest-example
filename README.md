# NestJS API - Backend Service

A NestJS-based backend API service providing user registration and AI-powered chat with token streaming capabilities. Built with TypeORM for database management and Azure AI Inference SDK for GitHub Models integration.

---

## Architecture

This backend service implements a modular architecture with the following components:

```
┌─────────────────────────────────────────────────────┐
│              NestJS Backend API                     │
│                                                     │
│  ┌─────────────────┐    ┌─────────────────┐       │
│  │  Registration   │    │    AI Chat      │       │
│  │    Module       │    │    Module       │       │
│  │                 │    │                 │       │
│  │  - Controller   │    │  - Controller   │       │
│  │  - Service      │    │  - Service      │       │
│  │  - Entity       │    │  - DTO          │       │
│  │  - DTO          │    │                 │       │
│  └────────┬────────┘    └────────┬────────┘       │
│           │                      │                 │
│           │ TypeORM              │ Azure AI SDK    │
│           │                      │                 │
└───────────┼──────────────────────┼─────────────────┘
            │                      │
   ┌────────▼───────┐    ┌─────────▼─────────┐
   │  PostgreSQL    │    │  GitHub Models    │
   │  Database      │    │  (gpt-4o-mini)    │
   └────────────────┘    └───────────────────┘
```

### Key Features

- **RESTful API**: Properly structured endpoints with versioning (`/api/v1/`)
- **TypeORM Integration**: Type-safe database operations with PostgreSQL
- **AI Streaming**: Server-Sent Events (SSE) for real-time token streaming
- **Modular Design**: Feature-based modules for scalability
- **DTO Validation**: Request validation using class-validator
- **Error Handling**: Consistent error responses with appropriate status codes

---

## Technology Stack

- **NestJS 10**: Progressive Node.js framework with TypeScript-first approach
- **TypeORM**: SQL ORM with PostgreSQL driver and entity management
- **Azure AI Inference SDK**: Official client for GitHub Models integration
- **Express**: Underlying HTTP server with SSE streaming capabilities
- **PostgreSQL**: Production-grade relational database
- **TypeScript**: Type safety and enhanced developer experience
- **Class Validator**: DTO validation and transformation

---

## Project Structure

```
nestjs-api/
├── src/
│   ├── main.ts                    # Application bootstrap and configuration
│   ├── app.module.ts              # Root module with TypeORM config
│   │
│   ├── registration/              # User registration module
│   │   ├── entities/
│   │   │   └── user.entity.ts     # User database entity
│   │   ├── dto/
│   │   │   └── create-user.dto.ts # Request validation DTO
│   │   ├── registration.controller.ts  # REST endpoints
│   │   ├── registration.service.ts     # Business logic
│   │   └── registration.module.ts      # Module definition
│   │
│   └── ai-chat/                   # AI streaming module
│       ├── dto/
│       │   └── chat-query.dto.ts  # Chat request DTO
│       ├── ai-chat.controller.ts  # SSE streaming endpoint
│       ├── ai-chat.service.ts     # Azure AI client integration
│       └── ai-chat.module.ts      # Module definition
│
├── Dockerfile                     # Production multi-stage build
├── Dockerfile.dev                 # Development with hot-reload
├── package.json                   # Dependencies and scripts
├── tsconfig.json                  # TypeScript configuration
├── nest-cli.json                  # NestJS CLI configuration
└── .gitignore                     # Git ignore rules
```

---

## Getting Started

### Prerequisites

- **Node.js 20+** (or use Docker)
- **PostgreSQL 16** (or use Docker Compose)
- **GitHub Personal Access Token** (for AI features)

### Installation

```bash
# Install dependencies
npm install

# Set up environment variables
cp .env.example .env
# Edit .env with your database credentials and GitHub token
```

### Environment Variables

Create a `.env` file with the following:

```env
# Database Configuration
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=bootcamp_user
DB_PASSWORD=your_secure_password
DB_DATABASE=bootcamp_db

# GitHub Models API
GITHUB_ENDPOINT=https://models.github.ai/inference
GITHUB_TOKEN=your_github_personal_access_token

# Application
PORT=3001
```

### Running the Application

```bash
# Development mode (with hot-reload)
npm run start:dev

# Production mode
npm run build
npm run start:prod

# Debug mode
npm run start:debug
```

### Using Docker

```bash
# Development mode with hot-reload
docker build -f Dockerfile.dev -t nestjs-api:dev .
docker run -p 3001:3001 \
  -v $(pwd):/app \
  -e DB_HOST=host.docker.internal \
  nestjs-api:dev

# Production mode
docker build -t nestjs-api:prod .
docker run -p 3001:3001 \
  -e DB_HOST=your-db-host \
  -e GITHUB_TOKEN=your-token \
  nestjs-api:prod
```

---

## Docker Deep Dive

### Development Dockerfile (`Dockerfile.dev`)

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
EXPOSE 3001
CMD ["npm", "run", "start:dev"]
```

**Characteristics:**
- Single-stage build for faster startup
- All dependencies (including dev dependencies)
- Hot-reload enabled via volume mounting
- Larger image size (~500MB)
- Ideal for rapid iteration and debugging

### Production Dockerfile (Multi-Stage)

```dockerfile
# Stage 1: Dependencies - Production packages only
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
RUN npm ci --only=production && npm cache clean --force

# Stage 2: Builder - Compile TypeScript
FROM node:20-alpine AS builder
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# Stage 3: Production - Minimal runtime
FROM node:20-alpine AS production
WORKDIR /app
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/package*.json ./
ENV NODE_ENV=production
EXPOSE 3001
CMD ["npm", "run", "start:prod"]
```

**Benefits:**
- Each stage cached independently for faster rebuilds
- Final image contains only compiled JavaScript (no TypeScript source)
- Zero dev dependencies in production
- Optimized size (~150MB vs ~500MB)
- Enhanced security with minimal attack surface

**Stage Breakdown:**
1. **deps**: Installs only production node_modules
2. **builder**: Compiles TypeScript to JavaScript in `dist/`
3. **production**: Copies only compiled output and production dependencies

---

## Database Management with TypeORM

### Configuration

TypeORM is configured in `app.module.ts`:

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { User } from './registration/entities/user.entity';

@Module({
  imports: [
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST,
      port: parseInt(process.env.DB_PORT || '5432'),
      username: process.env.DB_USERNAME,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_DATABASE,
      entities: [User],
      synchronize: process.env.NODE_ENV !== 'production', // Auto-sync in dev only
    }),
  ],
})
export class AppModule {}
```

**Important:**
- `synchronize: true` automatically creates/updates database schema
- **NEVER use `synchronize: true` in production** - use migrations instead
- For production, generate and run migrations:
  ```bash
  npm run typeorm migration:generate -- -n UserMigration
  npm run typeorm migration:run
  ```

### Entity Design

The User entity (`registration/entities/user.entity.ts`):

```typescript
import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 100 })
  name: string;

  @Column({ unique: true, length: 255 })
  email: string;

  @Column({ length: 20 })
  phone: string;

  @CreateDateColumn()
  createdAt: Date;
}
```

**Key Features:**
- `@PrimaryGeneratedColumn()`: Auto-incrementing primary key
- `@Column({ unique: true })`: Database-level constraint for email uniqueness
- `@CreateDateColumn()`: Automatically set timestamp on creation
- Type safety: TypeScript types match database column types

### Database Operations

Example service method:

```typescript
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from './entities/user.entity';

@Injectable()
export class RegistrationService {
  constructor(
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
  ) {}

  async create(createUserDto: CreateUserDto): Promise<User> {
    const user = this.userRepository.create(createUserDto);
    return await this.userRepository.save(user);
  }

  async findAll(): Promise<User[]> {
    return await this.userRepository.find({
      order: { createdAt: 'DESC' },
    });
  }
}
```

---

## AI Integration & Token Streaming

### GitHub Models Setup

GitHub Models provides access to leading AI models through Azure AI Inference SDK:

```typescript
import ModelClient from '@azure-rest/ai-inference';
import { AzureKeyCredential } from '@azure/core-auth';

const client = ModelClient(
  process.env.GITHUB_ENDPOINT,
  new AzureKeyCredential(process.env.GITHUB_TOKEN)
);
```

**Required:**
- GitHub Personal Access Token with `codespace` and `workflow` scopes
- Create token at: https://github.com/settings/tokens

### Streaming Implementation

The AI Chat service implements Server-Sent Events (SSE) for real-time streaming:

```typescript
import { Injectable } from '@nestjs/common';
import ModelClient from '@azure-rest/ai-inference';
import { AzureKeyCredential } from '@azure/core-auth';
import { createSseStream } from '@azure/core-sse';

@Injectable()
export class AiChatService {
  private client: ReturnType<typeof ModelClient>;

  constructor() {
    this.client = ModelClient(
      process.env.GITHUB_ENDPOINT,
      new AzureKeyCredential(process.env.GITHUB_TOKEN)
    );
  }

  async *streamChatResponse(question: string): AsyncGenerator<string> {
    const response = await this.client
      .path('/chat/completions')
      .post({
        body: {
          messages: [
            { role: 'system', content: 'You are a helpful assistant.' },
            { role: 'user', content: question }
          ],
          model: 'openai/gpt-4o-mini',
          stream: true,
          max_tokens: 150,
        },
      })
      .asNodeStream();

    const sseStream = createSseStream(response.body);
    
    for await (const event of sseStream) {
      if (event.data === '[DONE]') break;
      
      const data = JSON.parse(event.data);
      const content = data.choices?.[0]?.delta?.content;
      
      if (content) {
        yield content;
      }
    }
  }
}
```

### Controller Implementation

The controller handles SSE streaming to the client:

```typescript
import { Controller, Post, Body, Res } from '@nestjs/common';
import { Response } from 'express';
import { AiChatService } from './ai-chat.service';
import { ChatQueryDto } from './dto/chat-query.dto';

@Controller('api/v1/ai')
export class AiChatController {
  constructor(private readonly aiChatService: AiChatService) {}

  @Post('chat')
  async chat(@Body() chatQueryDto: ChatQueryDto, @Res() res: Response) {
    // Set SSE headers
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    try {
      for await (const chunk of this.aiChatService.streamChatResponse(chatQueryDto.question)) {
        res.write(`data: ${JSON.stringify({ content: chunk })}\n\n`);
      }
      
      res.write(`data: ${JSON.stringify({ done: true })}\n\n`);
      res.end();
    } catch (error) {
      res.write(`data: ${JSON.stringify({ error: error.message })}\n\n`);
      res.end();
    }
  }
}
```

**Why Streaming?**
- **Immediate feedback**: Users see responses as they're generated
- **Better UX**: Progressive disclosure vs. waiting for complete response
- **Memory efficiency**: Process chunks without buffering entire response
- **Timeout prevention**: Long responses won't hit HTTP request timeouts

---

## API Endpoints

### User Registration

**POST** `/api/v1/registration`

Register a new user in the system.

**Request Body:**
```json
{
  "name": "John Doe",
  "email": "john.doe@example.com",
  "phone": "+1234567890"
}
```

**Response (201 Created):**
```json
{
  "message": "Registration successful",
  "data": {
    "id": 1,
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890",
    "createdAt": "2025-10-15T01:22:09.137Z"
  }
}
```

**cURL Example:**
```bash
curl -X POST http://localhost:3001/api/v1/registration \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john.doe@example.com",
    "phone": "+1234567890"
  }'
```

### Get All Users

**GET** `/api/v1/registration`

Retrieve all registered users.

**Response (200 OK):**
```json
{
  "message": "Users retrieved successfully",
  "data": [
    {
      "id": 1,
      "name": "John Doe",
      "email": "john.doe@example.com",
      "phone": "+1234567890",
      "createdAt": "2025-10-15T01:22:09.137Z"
    }
  ]
}
```

### AI Chat

**POST** `/api/v1/ai/chat`

Stream AI-generated responses using Server-Sent Events.

**Request Body:**
```json
{
  "question": "What is Docker?"
}
```

**Response (200 OK - SSE Stream):**
```
data: {"content":"Docker"}

data: {"content":" is"}

data: {"content":" a"}

data: {"content":" containerization"}

data: {"content":" platform"}

data: {"done":true}
```

**cURL Example:**
```bash
curl -X POST http://localhost:3001/api/v1/ai/chat \
  -H "Content-Type: application/json" \
  -d '{"question": "What is Docker?"}' \
  -N  # Disable buffering to see stream in real-time
```

---

## Best Practices

### Environment Variables
- **Never commit `.env` files** - use `.env.example` as template
- Store secrets in secure vaults in production (AWS Secrets Manager, Azure Key Vault)
- Use different tokens for development and production

### Security
- **Token rotation**: Regenerate GitHub PAT regularly (every 90 days)
- **Rate limiting**: Implement backend rate limiting to prevent abuse
- **Input validation**: Always validate request bodies using DTOs with class-validator
- **SQL injection**: TypeORM parameterized queries prevent SQL injection
- **CORS**: Configure CORS appropriately for production domains

### Database
- **Never use `synchronize: true` in production** - use migrations
- **Use transactions** for multi-step database operations
- **Index frequently queried columns** (email, createdAt)
- **Implement soft deletes** instead of hard deletes for auditing

### Error Handling
```typescript
try {
  const user = await this.userRepository.save(createUserDto);
  return user;
} catch (error) {
  if (error.code === '23505') { // Unique violation
    throw new ConflictException('Email already exists');
  }
  throw new InternalServerErrorException('Registration failed');
}
```

---

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov
```

---

## Resources

- [NestJS Documentation](https://docs.nestjs.com)
- [TypeORM Documentation](https://typeorm.io)
- [Azure AI Inference SDK](https://www.npmjs.com/package/@azure-rest/ai-inference)
- [GitHub Models](https://github.com/marketplace/models)

---

## License

MIT License
