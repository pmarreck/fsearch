// SPDX-License-Identifier: GPL-2.0-or-later
#include "fsearch_glob.h"
#include <stdlib.h>
#define PCRE2_CODE_UNIT_WIDTH 8
#include <pcre2.h>

static unsigned char input[256];
static pcre2_code *pattern;
static pcre2_match_data *data;
static pcre2_match_context *context;

unsigned char *buffer(void) { return input; }

// @big_o {"function":"pages::prepare","id":"bounded","n":"patterns of at most 96 bytes","work":"compiles","model":"O(n)"}
int prepare(unsigned length, int glob, int sensitive, int literal) {
    if (length == 0 || length > 96) return 0;
    input[length] = 0;
    char *converted = glob ? fsearch_glob_to_regex((char *)input) : NULL;
    if (glob && !converted) return 0;
    int error;
    size_t offset;
    if (!context) {
        context = pcre2_match_context_create(NULL);
        if (!context) return 0;
        pcre2_set_match_limit(context, 20000);
        pcre2_set_depth_limit(context, 100);
        pcre2_set_heap_limit(context, 512);
    }
    pcre2_code_free(pattern);
    pcre2_match_data_free(data);
    data = NULL;
    pattern = pcre2_compile(glob ? (unsigned char *)converted : input, PCRE2_ZERO_TERMINATED,
                            (sensitive ? 0 : PCRE2_CASELESS) | (literal ? PCRE2_LITERAL : 0),
                            &error, &offset, NULL);
    free(converted);
    if (pattern) data = pcre2_match_data_create_from_pattern(pattern, NULL);
    return data != NULL;
}

// @big_o {"function":"pages::matches","id":"bounded","n":"paths under 256 bytes","work":"match calls","model":"O(n)"}
int matches(unsigned length) {
    if (!data || length >= sizeof input) return -1;
    int status = pcre2_match(pattern, input, length, 0, 0, data, context);
    return status >= 0 ? 1 : status == PCRE2_ERROR_NOMATCH ? 0 : -1;
}
