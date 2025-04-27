# Development Setup Guide

## Prerequisites

### Required Software

#### Java Development
- **Java**: OpenJDK 17 or higher
- **Maven**: 3.8+ or **Gradle**: 7.0+
- **IDE**: IntelliJ IDEA (recommended) or Eclipse

#### Frontend Development
- **Node.js**: 18.0+ (LTS recommended)
- **npm**: 9.0+ or **yarn**: 1.22+
- **IDE**: VS Code (recommended) with extensions

#### Database
- **PostgreSQL**: 13+ 
- **Redis**: 6.0+ (for caching and session management)

#### Development Tools
- **Git**: 2.30+
- **Docker**: 20.0+ (optional, for containerized development)
- **Docker Compose**: 1.29+ (optional)

### System Requirements
- **OS**: Windows 10+, macOS 10.15+, or Linux
- **RAM**: 8GB minimum, 16GB recommended
- **Storage**: 10GB free space
- **Network**: Internet connection for dependencies

## Environment Setup

### 1. Clone Repository

```bash
git clone https://github.com/your-org/ticketing-system.git
cd ticketing-system
```

### 2. Backend Setup (Spring Boot)

#### Install Java Dependencies
```bash
cd backend
./mvnw clean install
```

#### Database Setup
```bash
# Install PostgreSQL (Ubuntu/Debian)
sudo apt update
sudo apt install postgresql postgresql-contrib

# Install PostgreSQL (macOS with Homebrew)
brew install postgresql
brew services start postgresql

# Install PostgreSQL (Windows)
# Download installer from https://www.postgresql.org/download/windows/
```

#### Create Database
```bash
# Connect to PostgreSQL
sudo -u postgres psql

# Create database and user
CREATE DATABASE ticketing_system;
CREATE USER ticketing_user WITH PASSWORD 'your_password';
GRANT ALL PRIVILEGES ON DATABASE ticketing_system TO ticketing_user;
\q
```

#### Configure Application Properties
```bash
# Create application-dev.yml
cp src/main/resources/application.yml src/main/resources/application-dev.yml
```

**application-dev.yml:**
```yaml
spring:
  datasource:
    url: jdbc:postgresql://localhost:5432/ticketing_system
    username: ticketing_user
    password: your_password
    driver-class-name: org.postgresql.Driver
  
  jpa:
    hibernate:
      ddl-auto: update
    show-sql: true
    properties:
      hibernate:
        dialect: org.hibernate.dialect.PostgreSQLDialect
        format_sql: true
  
  redis:
    host: localhost
    port: 6379
    password: # leave empty for no password
  
  mail:
    host: smtp.gmail.com
    port: 587
    username: your-email@gmail.com
    password: your-app-password
    properties:
      mail:
        smtp:
          auth: true
          starttls:
            enable: true

jwt:
  secret: your-super-secret-key-change-in-production
  expiration: 86400000  # 24 hours
  refresh-expiration: 604800000  # 7 days

file:
  upload:
    dir: ./uploads
    max-size: 10485760  # 10MB

logging:
  level:
    com.ticketing: DEBUG
    org.springframework.security: DEBUG
    org.hibernate.SQL: DEBUG
```

#### Install Redis (Optional)
```bash
# Ubuntu/Debian
sudo apt install redis-server

# macOS
brew install redis
brew services start redis

# Windows
# Use WSL or download from https://github.com/microsoftarchive/redis/releases
```

#### Run Backend Application
```bash
# Development mode
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Or using IDE
# Set Active Profile to 'dev' in run configuration
```

### 3. Frontend Setup (Next.js)

#### Install Dependencies
```bash
cd frontend
npm install
# or
yarn install
```

#### Configure Environment Variables
```bash
# Create environment files
cp .env.example .env.local
```

**.env.local:**
```env
# API Configuration
NEXT_PUBLIC_API_BASE_URL=http://localhost:8080/api/v1
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Authentication
NEXTAUTH_SECRET=your-nextauth-secret-key
NEXTAUTH_URL=http://localhost:3000

# File Upload
NEXT_PUBLIC_MAX_FILE_SIZE=10485760

# Feature Flags
NEXT_PUBLIC_ENABLE_EMAIL_NOTIFICATIONS=true
NEXT_PUBLIC_ENABLE_FILE_ATTACHMENTS=true
```

#### Run Frontend Application
```bash
npm run dev
# or
yarn dev
```

The application will be available at `http://localhost:3000`

### 4. Docker Development (Optional)

#### Docker Compose Setup
```yaml
# docker-compose.dev.yml
version: '3.8'

services:
  postgres:
    image: postgres:15-alpine
    container_name: ticketing-postgres
    environment:
      POSTGRES_DB: ticketing_system
      POSTGRES_USER: ticketing_user
      POSTGRES_PASSWORD: dev_password
    ports:
      - "5432:5432"
    volumes:
      - postgres_data:/var/lib/postgresql/data

  redis:
    image: redis:7-alpine
    container_name: ticketing-redis
    ports:
      - "6379:6379"

  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile.dev
    container_name: ticketing-backend
    ports:
      - "8080:8080"
    depends_on:
      - postgres
      - redis
    environment:
      SPRING_PROFILES_ACTIVE: dev
      DB_HOST: postgres
      REDIS_HOST: redis
    volumes:
      - ./backend:/app
      - maven_deps:/root/.m2

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile.dev
    container_name: ticketing-frontend
    ports:
      - "3000:3000"
    depends_on:
      - backend
    environment:
      NEXT_PUBLIC_API_BASE_URL: http://localhost:8080/api/v1
    volumes:
      - ./frontend:/app
      - node_modules:/app/node_modules

volumes:
  postgres_data:
  maven_deps:
  node_modules:
```

#### Run with Docker
```bash
docker-compose -f docker-compose.dev.yml up -d
```

## IDE Configuration

### IntelliJ IDEA (Backend)

#### Required Plugins
- Spring Boot
- Lombok
- SonarLint
- GitToolBox

#### Project Settings
1. **File → Project Structure → Project**
   - Project SDK: Java 17
   - Project language level: 17

2. **File → Settings → Build, Execution, Deployment → Compiler → Annotation Processors**
   - Enable annotation processing

3. **Code Style Settings**
   ```xml
   <!-- Import code style from .idea/codeStyles/Project.xml -->
   <component name="ProjectCodeStyleConfiguration">
     <option name="USE_PER_PROJECT_SETTINGS" value="true" />
   </component>
   ```

#### Run Configuration
```xml
<!-- Spring Boot Run Configuration -->
<configuration default="false" name="TicketingApplication" type="SpringBootApplicationConfigurationType">
  <option name="ACTIVE_PROFILES" value="dev" />
  <option name="MAIN_CLASS_NAME" value="com.ticketing.TicketingApplication" />
  <module name="ticketing-system" />
  <option name="SPRING_BOOT_MAIN_CLASS" value="com.ticketing.TicketingApplication" />
</configuration>
```

### VS Code (Frontend)

#### Required Extensions
```json
{
  "recommendations": [
    "ms-vscode.vscode-typescript-next",
    "bradlc.vscode-tailwindcss",
    "esbenp.prettier-vscode",
    "ms-vscode.vscode-eslint",
    "formulahendry.auto-rename-tag",
    "christian-kohler.path-intellisense",
    "ms-vscode.vscode-json"
  ]
}
```

#### Workspace Settings
```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": true
  },
  "typescript.preferences.importModuleSpecifier": "relative",
  "emmet.includeLanguages": {
    "typescript": "html",
    "typescriptreact": "html"
  },
  "tailwindCSS.experimental.classRegex": [
    ["cva\\(([^)]*)\\)", "[\"'`]([^\"'`]*).*?[\"'`]"],
    ["cx\\(([^)]*)\\)", "(?:'|\"|`)([^']*)(?:'|\"|`)"]
  ]
}
```

## Development Workflow

### Git Workflow

#### Branch Strategy
```
main (production-ready code)
├── develop (integration branch)
│   ├── feature/ticket-creation
│   ├── feature/user-management
│   └── feature/email-notifications
├── hotfix/critical-bug-fix
└── release/v1.0.0
```

#### Commit Convention
```bash
# Format: <type>(<scope>): <description>
# Types: feat, fix, docs, style, refactor, test, chore

git commit -m "feat(tickets): add ticket creation functionality"
git commit -m "fix(auth): resolve JWT token expiration issue"
git commit -m "docs(api): update authentication endpoints documentation"
```

### Development Commands

#### Backend Commands
```bash
# Run tests
./mvnw test

# Run tests with coverage
./mvnw test jacoco:report

# Build application
./mvnw clean package

# Run with specific profile
./mvnw spring-boot:run -Dspring-boot.run.profiles=dev

# Generate API documentation
./mvnw javadoc:javadoc

# Database migration
./mvnw flyway:migrate

# Static code analysis
./mvnw sonar:sonar
```

#### Frontend Commands
```bash
# Development server
npm run dev

# Build for production
npm run build

# Start production server
npm run start

# Run tests
npm run test
npm run test:watch
npm run test:coverage

# Linting
npm run lint
npm run lint:fix

# Type checking
npm run type-check

# Bundle analyzer
npm run analyze
```

### Database Development

#### Migration Scripts
```sql
-- V1__Initial_schema.sql
CREATE TABLE users (
    id BIGSERIAL PRIMARY KEY,
    username VARCHAR(50) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    -- Additional fields...
);

-- V2__Add_ticket_priority.sql
ALTER TABLE tickets ADD COLUMN priority VARCHAR(10) NOT NULL DEFAULT 'MEDIUM';
```

#### Seed Data
```sql
-- data/dev-seed.sql
INSERT INTO users (username, email, password_hash, first_name, last_name, role)
VALUES 
  ('admin', 'admin@test.com', '$2a$10$...', 'Admin', 'User', 'ADMIN'),
  ('user1', 'user1@test.com', '$2a$10$...', 'John', 'Doe', 'USER'),
  ('support1', 'support1@test.com', '$2a$10$...', 'Jane', 'Smith', 'SUPPORT_AGENT');
```

### Testing

#### Backend Testing
```bash
# Unit tests
./mvnw test -Dtest=UserServiceTest

# Integration tests
./mvnw test -Dtest=TicketControllerIntegrationTest

# Test with specific profile
./mvnw test -Dspring.profiles.active=test
```

#### Frontend Testing
```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Visual regression tests
npm run test:visual
```

### Debugging

#### Backend Debugging
```yaml
# application-dev.yml
logging:
  level:
    com.ticketing: DEBUG
    org.springframework.web: DEBUG
    org.hibernate.SQL: DEBUG
    org.hibernate.type.descriptor.sql.BasicBinder: TRACE

# Debug HTTP requests
  org.springframework.web.client.RestTemplate: DEBUG
```

#### Frontend Debugging
```typescript
// Debug configuration
const debugConfig = {
  api: process.env.NODE_ENV === 'development',
  auth: process.env.NODE_ENV === 'development',
  ui: process.env.NODE_ENV === 'development'
}

// Usage
if (debugConfig.api) {
  console.log('API Request:', { method, url, data })
}
```

## Performance Monitoring

### Backend Monitoring
```yaml
# application-dev.yml
management:
  endpoints:
    web:
      exposure:
        include: health,info,metrics,prometheus
  metrics:
    export:
      prometheus:
        enabled: true
```

### Frontend Monitoring
```typescript
// Performance monitoring
if (process.env.NODE_ENV === 'development') {
  import('web-vitals').then(({ getCLS, getFID, getFCP, getLCP, getTTFB }) => {
    getCLS(console.log)
    getFID(console.log)
    getFCP(console.log)
    getLCP(console.log)
    getTTFB(console.log)
  })
}
```

## Troubleshooting

### Common Issues

#### Backend Issues
1. **Database Connection Failed**
   ```bash
   # Check PostgreSQL status
   sudo systemctl status postgresql
   
   # Check connection
   psql -h localhost -U ticketing_user -d ticketing_system
   ```

2. **Port Already in Use**
   ```bash
   # Find process using port 8080
   lsof -ti:8080
   kill -9 <PID>
   
   # Or change port in application.yml
   server:
     port: 8081
   ```

#### Frontend Issues
1. **Node Modules Issues**
   ```bash
   # Clear cache and reinstall
   rm -rf node_modules package-lock.json
   npm cache clean --force
   npm install
   ```

2. **Environment Variables Not Loading**
   ```bash
   # Check .env.local exists and has correct format
   cat .env.local
   
   # Restart development server
   npm run dev
   ```

### Logs and Monitoring

#### Backend Logs
```bash
# Application logs
tail -f logs/application.log

# Access logs
tail -f logs/access.log

# Error logs
tail -f logs/error.log
```

#### Frontend Logs
```bash
# Development server logs
npm run dev 2>&1 | tee logs/frontend.log

# Browser console
# Open Developer Tools → Console
```

## Code Quality

### Pre-commit Hooks
```bash
# Install husky
npm install --save-dev husky

# Setup hooks
npx husky install
npx husky add .husky/pre-commit "npm run lint && npm run type-check"
npx husky add .husky/commit-msg "npx commitlint --edit $1"
```

### Code Analysis
```bash
# Backend: SonarQube analysis
./mvnw sonar:sonar

# Frontend: ESLint analysis
npm run lint:report
```

This development setup provides a comprehensive foundation for building the ticketing system with proper tooling, monitoring, and best practices.