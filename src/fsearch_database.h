#pragma once

#include <gio/gio.h>

#include "fsearch_database_entry_info.h"
#include "fsearch_database_info.h"
#include "fsearch_database_search_info.h"
#include "fsearch_database_work.h"
#include "fsearch_result.h"

G_BEGIN_DECLS

#define FSEARCH_TYPE_DATABASE fsearch_database_get_type()
G_DECLARE_FINAL_TYPE(FsearchDatabase, fsearch_database, FSEARCH, DATABASE, GObject)

typedef void
(*FsearchDatabaseForeachFunc)(FsearchDatabaseEntry *entry, gpointer user_data);

void
fsearch_database_queue_work(FsearchDatabase *self, FsearchDatabaseWork *work);

// Cancels the most recently queued scan (SCAN/RESCAN/RESCAN_INDEX), however it was triggered.
// No-op if none is pending. Only the filesystem walk can be aborted, not applying its results.
void
fsearch_database_cancel_scan(FsearchDatabase *self);

void
fsearch_database_cancel(FsearchDatabase *self);

FsearchResult
fsearch_database_try_get_search_info(FsearchDatabase *self, uint32_t view_id, FsearchDatabaseSearchInfo **info_out);

FsearchResult
fsearch_database_try_get_database_info(FsearchDatabase *self, FsearchDatabaseInfo * *info_out);

FsearchResult
fsearch_database_rescan_blocking(FsearchDatabase *self);

void
fsearch_database_selection_foreach(FsearchDatabase *self,
                                   uint32_t view_id,
                                   FsearchDatabaseForeachFunc func,
                                   gpointer user_data);

// For synchronous consumers of a completed search, never the GUI render loop.
FsearchDatabaseEntryInfo *
fsearch_database_get_item_info_blocking(FsearchDatabase *self,
                                        uint32_t view_id,
                                        uint32_t idx,
                                        FsearchDatabaseEntryInfoFlags flags);

FsearchResult
fsearch_database_try_get_item_info(FsearchDatabase *self,
                                   uint32_t view_id,
                                   uint32_t idx,
                                   FsearchDatabaseEntryInfoFlags flags,
                                   FsearchDatabaseEntryInfo **info_out);

FsearchDatabase *
fsearch_database_new(GFile *file,
                     FsearchDatabaseIncludeManager *include_manager,
                     FsearchDatabaseExcludeManager *exclude_manager);

// Configures the next database load before work is queued. This lets a deliberate stale-index
// policy bypass configuration comparison and suppresses loader-triggered background scans.
void
fsearch_database_set_load_policy(FsearchDatabase *self,
                                 gboolean allow_stale_configuration,
                                 gboolean allow_startup_scans);

G_END_DECLS
