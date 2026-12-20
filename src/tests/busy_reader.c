#include "fsearch_database.h"

// Model the search callback winning the race with the worker's unlock.
// Only a nonblocking read can return BUSY. The real blocking path still
// has to produce every expected result from the indexed test directory.
FsearchResult
__wrap_fsearch_database_try_get_item_info(FsearchDatabase *db,
                                          uint32_t view_id,
                                          uint32_t idx,
                                          FsearchDatabaseEntryInfoFlags flags,
                                          FsearchDatabaseEntryInfo **info_out) {
    return FSEARCH_RESULT_DB_BUSY;
}
