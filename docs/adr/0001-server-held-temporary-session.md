# ADR-0001: One server-held session with temporary files

## Status and date

Accepted, 2026-12-29, David Hoyt.

## Context

The previous version kept files in a database so that they could be cleaned up. One
person uses the application at a time and every file is temporary.

## Decision

Keep one session in server memory and its files in a temporary directory. Files are
deleted by the user's "Clean up files" button and when the server starts.

## Alternatives rejected and why

- Database: another service to run, only to track files that are deleted anyway.
- Browser storage: the conversions need server programs and large files.
- Timed cleanup: rejected by the owner; the user is responsible.

## Consequences

A restart loses unfinished work. Forgotten files stay until the next cleanup or
restart. This departs from the session profile; see E-1 in docs/EXCEPTIONS.md.
