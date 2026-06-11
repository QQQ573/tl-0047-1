package com.goldenmonkey.adoption.util;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.Date;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

public class JwtUtil {

    private static final String SECRET = "golden-monkey-adoption-secret-key-2026";
    private static final long EXPIRATION_MS = 2 * 60 * 60 * 1000L;

    public static String generateToken(String email, String name) {
        long now = System.currentTimeMillis();
        long exp = now + EXPIRATION_MS;

        String header = base64Encode("{\"alg\":\"HS256\",\"typ\":\"JWT\"}");
        String payload = base64Encode("{\"sub\":\"" + escapeJson(email) + "\",\"name\":\"" + escapeJson(name != null ? name : "") + "\",\"iat\":" + now + ",\"exp\":" + exp + "}");
        String signature = hmacSha256(header + "." + payload);

        return header + "." + payload + "." + signature;
    }

    public static TokenInfo parseToken(String token) {
        if (token == null || !token.startsWith("Bearer ")) {
            return null;
        }
        token = token.substring(7);
        String[] parts = token.split("\\.");
        if (parts.length != 3) {
            return null;
        }
        String expectedSig = hmacSha256(parts[0] + "." + parts[1]);
        if (!expectedSig.equals(parts[2])) {
            return null;
        }
        String payloadJson = base64Decode(parts[1]);
        if (payloadJson == null) {
            return null;
        }
        try {
            String sub = extractJsonValue(payloadJson, "sub");
            String name = extractJsonValue(payloadJson, "name");
            long exp = Long.parseLong(extractJsonValue(payloadJson, "exp"));
            if (System.currentTimeMillis() > exp) {
                return null;
            }
            return new TokenInfo(sub, name);
        } catch (Exception e) {
            return null;
        }
    }

    public static class TokenInfo {
        private final String email;
        private final String name;

        public TokenInfo(String email, String name) {
            this.email = email;
            this.name = name;
        }

        public String getEmail() {
            return email;
        }

        public String getName() {
            return name;
        }
    }

    private static String base64Encode(String s) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(s.getBytes(StandardCharsets.UTF_8));
    }

    private static String base64Decode(String s) {
        try {
            return new String(Base64.getUrlDecoder().decode(s), StandardCharsets.UTF_8);
        } catch (Exception e) {
            return null;
        }
    }

    private static String hmacSha256(String data) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            SecretKeySpec key = new SecretKeySpec(SECRET.getBytes(StandardCharsets.UTF_8), "HmacSHA256");
            mac.init(key);
            byte[] hash = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (Exception e) {
            throw new RuntimeException(e);
        }
    }

    private static String escapeJson(String s) {
        return s.replace("\\", "\\\\").replace("\"", "\\\"");
    }

    private static String extractJsonValue(String json, String key) {
        String search = "\"" + key + "\":";
        int idx = json.indexOf(search);
        if (idx < 0) return "";
        int start = idx + search.length();
        if (start >= json.length()) return "";
        if (json.charAt(start) == '"') {
            start++;
            int end = json.indexOf('"', start);
            return end > start ? json.substring(start, end) : "";
        } else {
            int end = start;
            while (end < json.length() && json.charAt(end) != ',' && json.charAt(end) != '}') {
                end++;
            }
            return json.substring(start, end).trim();
        }
    }
}
