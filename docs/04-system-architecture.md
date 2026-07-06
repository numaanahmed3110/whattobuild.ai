# System Architecture

## Objective

Convert conversations into structured problem opportunities.

---

## High-Level Architecture

User
↓
Chat UI
↓
Conversation Manager
↓
Psychological Profile Builder
↓
Adaptive Question Engine
↓
Problem Extraction Engine
↓
Opportunity Scoring Engine
↓
Report Generator

---

## Frontend

Stack:
- Next.js App Router
- TypeScript
- Tailwind CSS
- Vercel AI SDK

Responsibilities:
- chat interface
- message rendering
- session handling
- loading states
- report rendering

---

## Backend

Responsibilities:
- stream AI responses
- maintain session state
- profile updates
- opportunity analysis
- report generation

---

## Services

ConversationService
ProfileService
QuestionEngine
ProblemEngine
OpportunityEngine
ReportService

---

## Session Flow

Message
↓
Profile Update
↓
Problem Extraction
↓
Question Generation
↓
Response Stream

---

## References

See:
- docs/05-ai-psychology-engine.md
- docs/06-conversation-engine.md
- docs/09-api-specification.md