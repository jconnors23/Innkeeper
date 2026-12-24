# Innkeeper local tasks and Lightsail deploy placeholders.

LIGHTSAIL_HOST ?= CHANGE_ME_HOST
LIGHTSAIL_USER ?= CHANGE_ME_USER
LIGHTSAIL_KEY ?= CHANGE_ME_KEY_PATH
LIGHTSAIL_DIR ?= /opt/bitnami/projects/Innkeeper
PM2_NAME ?= Innkeeper

.PHONY: help install build test test-coverage watch-test-coverage dev start clean deploy

help:
	@echo "make install              Install packages from package-lock.json"
	@echo "make build                Compile TypeScript to dist/"
	@echo "make test                 Run unit tests"
	@echo "make test-coverage        Run unit tests with coverage"
	@echo "make watch-test-coverage  Rerun coverage when .ts files change"
	@echo "make dev                  Run the bot from TypeScript"
	@echo "make start                Build, then run the compiled bot"
	@echo "make clean                Remove dist/ and coverage/"
	@echo "make deploy               Deploy to Lightsail (placeholders until filled in)"

install:
	npm ci

build:
	npm run build

test:
	npm test

test-coverage:
	npm run test-coverage

watch-test-coverage:
	npm run watch-test-coverage

dev:
	npm run dev

start: build
	npm run start

clean:
	rm -rf dist coverage

deploy:
	@if [ "$(LIGHTSAIL_HOST)" = "CHANGE_ME_HOST" ] || [ "$(LIGHTSAIL_USER)" = "CHANGE_ME_USER" ] || [ "$(LIGHTSAIL_KEY)" = "CHANGE_ME_KEY_PATH" ]; then \
		echo "Set LIGHTSAIL_HOST, LIGHTSAIL_USER, and LIGHTSAIL_KEY before deploying."; \
		echo "Example: make deploy LIGHTSAIL_HOST=203.0.113.10 LIGHTSAIL_USER=bitnami LIGHTSAIL_KEY=./lightsail.pem"; \
		exit 1; \
	fi
	ssh -i "$(LIGHTSAIL_KEY)" "$(LIGHTSAIL_USER)@$(LIGHTSAIL_HOST)" "set -e; cd $(LIGHTSAIL_DIR); git pull; npm ci; npm run build; pm2 restart $(PM2_NAME)"
