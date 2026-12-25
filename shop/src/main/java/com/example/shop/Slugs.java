package com.example.shop;

import java.util.Locale;

public final class Slugs {
    private Slugs() {}

    public static String of(String raw) {
        if (raw == null) return "item";
        String slug = raw.toLowerCase(Locale.ROOT)
                .replaceAll("[^a-z0-9]+", "-")
                .replaceAll("^-|-$", "");
        return slug.isBlank() ? "item" : slug;
    }
}
