FROM node:20-alpine

WORKDIR /app

# Install dependencies
COPY package*.json ./
RUN npm install

# Copy source code
COPY . .

# Expose port 10000 (Render's default)
EXPOSE 10000

# Start development server on 0.0.0.0:10000
CMD ["npm", "run", "dev", "--", "-H", "0.0.0.0", "-p", "10000"]

