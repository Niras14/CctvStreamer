# CCTV Network Monitor

## Overview

This is a full-stack CCTV camera management and monitoring system built with React and Express. The application provides real-time camera discovery, streaming capabilities, and a web-based interface for managing multiple CCTV cameras on a network. It features automatic camera detection, live video streaming through HLS, and a responsive dashboard with configurable grid layouts for viewing multiple camera feeds simultaneously.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript using Vite as the build tool
- **UI Library**: Shadcn/ui components built on Radix UI primitives with Tailwind CSS for styling
- **State Management**: TanStack Query for server state management and caching
- **Routing**: Wouter for lightweight client-side routing
- **Real-time Communication**: WebSocket connection for live updates from the server

### Backend Architecture
- **Framework**: Express.js with TypeScript running on Node.js
- **API Design**: RESTful API with WebSocket support for real-time features
- **Data Storage**: In-memory storage implementation with interface for future database integration
- **Streaming**: FFmpeg integration for RTSP to HLS stream conversion
- **Camera Discovery**: Network scanning service for automatic CCTV camera detection

### Data Storage Solutions
- **Current**: In-memory storage using Maps for development and testing
- **Database Ready**: Drizzle ORM configured for PostgreSQL with migration support
- **Schema**: Defined camera and discovery settings tables with proper relationships

### Authentication and Authorization
- **Current Implementation**: No authentication system in place
- **Session Management**: Express session configuration present but not actively used
- **Future Ready**: Session store configured for PostgreSQL integration

### External Dependencies
- **Database**: PostgreSQL via Neon serverless (configured but not actively used)
- **Video Processing**: FFmpeg for stream conversion and processing
- **Network Discovery**: Native system tools for network scanning
- **Real-time Updates**: WebSocket server integrated with HTTP server
- **UI Components**: Extensive Radix UI component library for accessibility
- **Styling**: Tailwind CSS with custom design system and dark theme

### Key Architectural Decisions

**Monorepo Structure**: Single repository with shared TypeScript schemas between client and server, enabling type safety across the full stack.

**Streaming Strategy**: RTSP to HLS conversion using FFmpeg allows browser-compatible video streaming without plugins while maintaining low latency for security applications.

**Real-time Architecture**: WebSocket integration provides instant updates for camera status changes, discovery progress, and system alerts without polling.

**Modular Storage**: Interface-based storage design allows easy switching between in-memory development storage and production database systems.

**Component-Driven UI**: Comprehensive component library ensures consistent user experience and rapid feature development with accessibility built-in.