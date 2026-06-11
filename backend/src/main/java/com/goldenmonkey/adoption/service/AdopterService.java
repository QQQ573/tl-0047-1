package com.goldenmonkey.adoption.service;

import org.springframework.stereotype.Service;

import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

@Service
public class AdopterService {

    private static final long CODE_TTL_MS = 60 * 1000L;

    private final Map<String, CodeEntry> codeStore = new ConcurrentHashMap<>();

    public String generateCode(String email) {
        String code = String.format("%06d", ThreadLocalRandom.current().nextInt(0, 1_000_000));
        codeStore.put(email.toLowerCase(), new CodeEntry(code, System.currentTimeMillis() + CODE_TTL_MS));
        return code;
    }

    public boolean verifyCode(String email, String code) {
        if (email == null || code == null) return false;
        CodeEntry entry = codeStore.get(email.toLowerCase());
        if (entry == null) return false;
        if (System.currentTimeMillis() > entry.expireAt) {
            codeStore.remove(email.toLowerCase());
            return false;
        }
        boolean ok = entry.code.equals(code);
        if (ok) {
            codeStore.remove(email.toLowerCase());
        }
        return ok;
    }

    private static class CodeEntry {
        final String code;
        final long expireAt;

        CodeEntry(String code, long expireAt) {
            this.code = code;
            this.expireAt = expireAt;
        }
    }
}
