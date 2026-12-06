# Image for Render (or any Docker host): Node 24 + the hidden Chromium that opens the ABA payment link.
FROM node:24-bookworm-slim

WORKDIR /app
ENV NODE_ENV=production \
    PLAYWRIGHT_BROWSERS_PATH=/ms-playwright

COPY package.json package-lock.json ./
RUN npm ci --omit=dev \
 # Chromium (same version as playwright-core in package.json) and the Linux libraries it needs
 && npx playwright-core install --with-deps --only-shell chromium \
 && npm cache clean --force \
 && rm -rf /var/lib/apt/lists/*

COPY . .

# The database and the seller-key secret live on Render's persistent disk (mounted at /var/data).
ENV DB_FILE=/var/data/store.db \
    TRUST_PROXY=1 \
    ABA_BROWSER_CHANNEL=chromium

# Render sets PORT; 3000 is the default when you run the image yourself.
EXPOSE 3000
CMD ["node", "src/server.js"]
