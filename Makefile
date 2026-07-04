.PHONY: install build start dev package clean

install:
	npm install

build:
	npm run build

start:
	npm start

dev:
	npm run dev

# Build the deployment package for Alibaba Cloud Function Compute.
# Zips the 4 required items directly (not the parent folder).
package: build
	rm -f deploy.zip
	zip -r deploy.zip dist node_modules package.json .env
	@echo "deploy.zip ready. Upload it to Alibaba Cloud Function Compute."

clean:
	rm -rf dist deploy.zip
