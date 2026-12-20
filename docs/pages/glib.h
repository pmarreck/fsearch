// Only the GLib string operations used by fsearch_glob.c, for Wasm builds.
#pragma once
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <limits.h>

#define G_MININT64 INT64_MIN
#define G_GINT64_FORMAT "lld"
#define MAX(a,b) ((a) > (b) ? (a) : (b))
#define TRUE 1
#define FALSE 0
#define g_return_val_if_fail(test, value) if (!(test)) return value
#define g_ascii_strtoll strtoll
#define g_strndup strndup
typedef long long gint64;
static inline void release_string(char **str) { free(*str); }
#define g_autofree __attribute__((cleanup(release_string)))

typedef struct {
    size_t len;
    char str[8192];
} GString;

static inline GString *g_string_sized_new(size_t hint) {
    GString *s = calloc(1, sizeof *s);
    if (!s) __builtin_trap();
    return s;
}

// @big_o {"function":"pages::g_string_append","id":"append","n":"bytes","work":"copies","model":"O(n)"}
static inline void g_string_append(GString *s, const char *text) {
    size_t n = strlen(text);
    if (n >= sizeof s->str - s->len) __builtin_trap();
    memcpy(s->str + s->len, text, n + 1);
    s->len += n;
}

static inline GString *g_string_new(const char *text) {
    GString *s = g_string_sized_new(0);
    if (text) g_string_append(s, text);
    return s;
}

static inline void g_string_append_c(GString *s, char c) {
    if (s->len + 1 >= sizeof s->str) __builtin_trap();
    s->str[s->len++] = c;
}

#define g_string_append_printf(s, ...) do { \
    char digits[128]; \
    int n = snprintf(digits, sizeof digits, __VA_ARGS__); \
    if (n < 0 || n >= sizeof digits) __builtin_trap(); \
    g_string_append(s, digits); \
} while (0)

static inline char *g_string_free(GString *s, int discard) {
    char *out = discard ? NULL : strdup(s->str);
    free(s);
    return out;
}
