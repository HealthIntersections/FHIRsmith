# TX-Import: Medical Terminology Import Tool

A comprehensive CLI tool for importing various medical terminology standards into SQLite databases and other formats
for use by FHIRsmith. The tool supports LOINC, SNOMED CT, UNII, NDC, and provides extensible architecture for
additional terminologies.

## Table of Contents

- [Installation](#installation)
- [Quick Start](#quick-start)
- [Available Terminologies](#available-terminologies)
- [Common Commands](#common-commands)
- [Configuration Management](#configuration-management)
- [Terminology-Specific Usage](#terminology-specific-usage)
  - [sqlite-v2 Terminology Files](#sqlite-v2-terminology-files)
- [Advanced Features](#advanced-features)
- [Troubleshooting](#troubleshooting)

## Installation

1. **Prerequisites:**
   ```bash
   # Node.js 16+ required
   npm install 
   chmod +x tx-import.js
   ln -s $(pwd)/tx-import.js /usr/local/bin/tx-import
   ./tx-import.js list
   ```

2. **Get help for a specific terminology:**
   ```bash
   ./tx-import.js loinc --help
   ```

3. **Import LOINC data (interactive):**
   ```bash
   ./tx-import.js loinc import
   ```

4. **Import with parameters (non-interactive):**
   ```bash
   ./tx-import.js loinc import \
     --source /path/to/loinc/files \
     --dest ./data/loinc.db \
     --version "LOINC-2.78" \
     --yes
   ```

5. **Bring an existing database's text index up to date** (what text filters search, by the rules
   in [Text filters](../README.md#text-filters); needed since FHIRsmith 1.0.3), without importing
   again. Run it while no server has the file open:
   ```bash
   ./tx-import.js loinc upgrade-text-index --dest ./data/loinc.db
   node tx/importers/import-icd11.js --text-index-only --dest ./data/icd11.db
   ```

## Available Terminologies

| Terminology | Command | Description | Duration |
|------------|---------|-------------|----------|
| **LOINC** | `loinc` | Logical Observation Identifiers Names and Codes | 45-120 min |
| **LOINC Subset** | `loinc-subset` | Create LOINC subsets for testing | 5-15 min |
| **SNOMED CT** | `snomed` | SNOMED Clinical Terms | 2-6 hours |
| **RxNorm** | `rxnorm-v2` | Prescribable drug nomenclature (NLM), as a sqlite-v2 file - see [RxNorm Import](#rxnorm-import) | 15-45 min |
| **RxNorm Subset** | `rxnorm-subset` | Create RxNorm subsets for testing | 10-30 min |
| **UNII** | `unii` | Unique Ingredient Identifier (FDA) | 15-45 min |
| **NDC** | `ndc` | National Drug Code Directory | 30-90 min |
| **sqlite-v2 files** | `loinc-v2`, `loinc-v2-classic`, `snomed-v2`, `snomed-v2-from-cache`, `rxnorm-v2`, `cpt-v2-classic`, `icd11-v2-classic`, `ndc-v2-classic`, `omop-v2-classic`, `unii-v2-classic` | LOINC, SNOMED CT, RxNorm, CPT, ICD-11, NDC, OMOP and UNII as sqlite-v2 terminology files - see [sqlite-v2 Terminology Files](#sqlite-v2-terminology-files) | varies |

## Common Commands

To import:

```bash
tx-import loinc import
tx-import snomed import
tx-import rxnorm-v2 import -s /path/to/RxNorm_full_MMDDYYYY/rrf -d ./data/rxnorm-MMDDYYYY.db -v MMDDYYYY
tx-import unii import
tx-import ndc import
tx-import loinc-subset subset
tx-import rxnorm-subset subset
```

See additional commands below. 

## Basic Functionality

* LOINC: Import from a full Download (all files, including accessories)
* SNOMED: Import from a full snapshot download
* RxNorm: Import from RxNorm Full Monthly Release (RRF files), into a sqlite-v2 file
* UNII: Import from a set of past downloads (see discussion below about UNII)
* NDC: import from NDC downloads

In addition, there's functionality to create test subsets for LOINC and RxNorm.
For SNOMED CT, use the SCT subset functionality (documented in the tx-ecosystem IG).


## Full Command Documentation

### Global Commands

```bash
# List all available terminology importers
tx-import list

# Show configuration management options
tx-import config

# Display help for any command
tx-import help [command]
```

### Import Commands Pattern
Each terminology follows the same command pattern:

```bash
# Basic import (interactive)
tx-import <terminology> import

# Import with options
tx-import <terminology> import [options]

# Validate source files
tx-import <terminology> validate --source /path/to/files

# Check database status  
tx-import <terminology> status --dest /path/to/database
```

### Common Import Options

| Option | Description | Example |
|--------|-------------|---------|
| `-s, --source <path>` | Source file/directory | `--source ./loinc_files/` |
| `-d, --dest <path>` | Destination database | `--dest ./data/loinc.db` |
| `-v, --version <ver>` | Version identifier | `--version "2.78"` |
| `-y, --yes` | Skip confirmations | `--yes` |
| `--verbose` | Enable detailed logging | `--verbose` |
| `--no-indexes` | Skip index creation | `--no-indexes` |

## Configuration Management

The tool remembers your previous inputs and suggests them as defaults:

### View Configuration History
```bash
# Show all saved configurations
tx-import config:show

# Show config for specific terminology
tx-import config:show --terminology loinc
```

### Clear Configuration
```bash
# Clear config for specific terminology
tx-import config:clear --terminology loinc

# Clear all configurations
tx-import config:clear --all
```

### Import/Export Configuration
```bash
# Export configuration to file
tx-import config:export --output my-config.json

# Import configuration from file
tx-import config:import --input my-config.json
```

## Terminology-Specific Usage

### LOINC Import

**Full LOINC Database Import:**
```bash
# Interactive mode
tx-import loinc import

# Batch mode
tx-import loinc import \
  --source /path/to/loinc_distribution \
  --dest ./data/loinc.db \
  --version "LOINC-2.78" \
  --yes

# Import selected language variants only
tx-import loinc import \
  --source /path/to/loinc_distribution \
  --dest ./data/loinc.db \
  --version "LOINC-2.78" \
  --languages cs,fr,de \
  --yes
```

**Options:**
- `--main-only`: Import only main codes (skip language variants)
- `--languages <codes>`: Import selected language variants by comma-separated ISO codes (for example `cs,fr,de` or `cs-CZ,fr-FR`). Missing requested variants fail before importing. Cannot be combined with `--main-only`.
- `--no-indexes`: Skip index creation for faster import

**Required Source Structure:**
```
loinc_distribution/
├── LoincTable/
│   └── Loinc.csv
├── AccessoryFiles/
│   ├── PartFile/
│   │   ├── Part.csv
│   │   └── LoincPartLink_Primary.csv
│   ├── ConsumerName/
│   │   └── ConsumerName.csv
│   └── LinguisticVariants/
│       └── [language files]
```

### LOINC Subset Creation

**Create Test Subset:**
```bash
# Interactive mode
tx-import loinc-subset subset

# With parameters
tx-import loinc-subset subset \
  --source /path/to/full/loinc \
  --dest ./loinc-subset \
  --codes ./my-codes.txt \
  --yes
```

**Codes File Format** (`my-codes.txt`):
```
# One LOINC code per line
# Comments start with #
33747-0
1975-2
6690-2
```

**Options:**
- `--codes <file>`: Text file with LOINC codes (one per line)
- `--expand-part-links`: Expand codes based on PartLink relationships

### SNOMED CT Import

**Import SNOMED CT:**
```bash
# Interactive mode - auto-detects edition and version from RF2 files
tx-import snomed import

# Fully automatic (auto-detects edition/version, no prompts)
tx-import snomed import \
  --source /path/to/rf2/files \
  --dest ./data/snomed.cache \
  --license /path/to/license.txt \
  --yes

# Manual edition/version specification
tx-import snomed import \
  --source /path/to/rf2/files \
  --dest ./data/snomed.cache \
  --edition "900000000000207008" \
  --version "20250801" \
  --license /path/to/license.txt \
  --yes

# With custom URI (overrides edition/version)
tx-import snomed import \
  --source /path/to/rf2/files \
  --dest ./data/snomed.cache \
  --uri "http://snomed.info/sct/900000000000207008/version/20250301" \
  --license /path/to/license.txt \
  --yes
```

**License:** `--license` is required: a text file with the license the edition is distributed
under (for the tx-ecosystem test subset, its `license.txt`). The importer puts it in the cache
file, so that it goes wherever the cache goes; the server doesn't read it. The interactive mode
asks for it if it isn't given.

**Cache format:** the importer writes cache format 21, which is the only format the server reads:
an edition imported by an earlier version has to be imported again. Format 21 carries the license
and the text indexes that `$expand` filters and ECL term filters search, built at import, so the
server builds nothing when the cache loads or is searched.

**Auto-Detection:**
The importer automatically detects the edition and version from RF2 files by:
1. Parsing filenames like `sct2_Concept_Snapshot_INT_20250201.txt`
2. Reading the `moduleId` and `effectiveTime` from the first concept record

In interactive mode, you'll be asked to confirm the detected values. With `--yes`, the detected values are used automatically.

**Supported Editions:**
- International (900000000000207008)
- US Edition (731000124108)
- UK Edition (83821000000107)
- Australian Edition (32506021000036107)
- [And many more...]

**Required RF2 Structure:**
```
rf2_files/
├── Terminology/
│   ├── sct2_Concept_*.txt
│   ├── sct2_Description_*.txt
│   └── sct2_Relationship_*.txt
└── Refset/
    └── [various refset files]
```

### RxNorm Import

RxNorm is imported into a sqlite-v2 terminology file, which the library loads with
`rxnorm-v2:<file>` (the `rxnorm:` source type and its importer are gone: the sqlite-v2 provider
serves RxNorm). The command and its options are under
[sqlite-v2 Terminology Files](#sqlite-v2-terminology-files):

```bash
tx-import rxnorm-v2 import -s /path/to/RxNorm_full_MMDDYYYY/rrf -d ./data/rxnorm-MMDDYYYY.db -v MMDDYYYY
```

`-v` is required (the release date, `MMDDYYYY`): it isn't taken from the folder name.

**Required RRF Structure:**
```
rrf/
├── RXNCONSO.RRF       (required - concepts/names)
├── RXNREL.RRF         (required - relationships)
├── RXNSTY.RRF         (required - semantic types)
└── RXNATOMARCHIVE.RRF (optional - archived atoms)
```
Other files in the folder are not read.

**Source File Format:**
RxNorm uses Rich Release Format (RRF), which is pipe-delimited with fields ending in `|`.
Download the "RxNorm Full Monthly Release" from the [NLM RxNorm page](https://www.nlm.nih.gov/research/umls/rxnorm/docs/rxnormfiles.html).

### RxNorm Subset Creation

**Create Test Subset:**
```bash
# Interactive mode
tx-import rxnorm-subset subset

# With parameters
tx-import rxnorm-subset subset \
  --source /path/to/rxnorm/rrf \
  --dest ./rxnorm-subset \
  --codes ./my-codes.txt \
  --yes

# Without relationship expansion (faster, smaller subset)
tx-import rxnorm-subset subset \
  --source /path/to/rxnorm/rrf \
  --dest ./rxnorm-subset \
  --codes ./my-codes.txt \
  --no-expand \
  --yes
```

**Codes File Format** (`my-codes.txt`):
```
# One RxNorm CUI per line
# Comments start with #
161    # acetaminophen
1191   # aspirin
5640   # ibuprofen
```

**Options:**
- `--no-expand`: Skip relationship expansion (just include listed codes)
- `--include-synonyms`: Include synonym (SY) term types
- `--include-archived`: Include archived concepts from RXNATOMARCHIVE
- `--max-iterations <n>`: Maximum relationship expansion iterations (default: 5)

**Relationship Expansion:**
By default, the subset tool expands your target codes to include related concepts:
- Ingredients of drug products
- Drug forms and dose forms
- Components and constituents

This ensures that if you include a branded drug, you also get its ingredients, which are required for terminology operations.

### UNII Import

**Import UNII Data:**
```bash
# Interactive mode
tx-import unii import

# Batch mode
tx-import unii import \
  --source ./unii_data.txt \
  --dest ./data/unii.db \
  --version "2025-01" \
  --yes
```

**Source File Format** (tab-delimited):
```
Display_Name	Type	UNII	PT
Aspirin	CN	R16CO5Y76E	aspirin
Acetaminophen	CN	362O9ITL9D	acetaminophen
```

### NDC Import

The NDC import builds one database from every FDA download it finds, so that codes that have left
the market are still known (inactive, with when they were last seen): a code doesn't stop being
valid because the product is no longer sold.

**Import NDC Data:**
```bash
# Interactive mode
tx-import ndc import

# Full import
tx-import ndc import \
  --source /path/to/ndc \
  --dest ./data/ndc.db \
  --yes

# Products only
tx-import ndc import --products-only
```

**Source Structure:**

The source directory is searched recursively for the FDA files, loose or in zips:

| File | Download | |
|------|----------|---|
| product.txt / package.txt | ndctext.zip, ndc.zip (ndcxls.zip has the same as .xls) | current listings |
| Products_excluded.txt / Packages_excluded.txt | ndc_excluded.zip | listings that have left the directory |
| unfinished_product.txt / unfinished_package.txt | ndc_unfinished.zip | unfinished drugs |
| unfinished_products_excluded.txt / unfinished_packages_excluded.txt | ndc_unfinished_excluded.zip | unfinished drugs that have left |
| compounders_ndc_directory.txt | compounders_ndc_directory.zip | 503B outsourcing facility products |
| drug-ndc-0001-of-0001.json | openFDA bulk download (loose or zipped) | properties only (see below) |

Each copy is a snapshot. A zip named the way the Wayback Machine downloads are
(`20160609215020-ndctext.zip`) is dated by its name; loose files are dated by their folder name
if it's a date (`2025-07-11/product.txt`), otherwise by their modification time. Folders starting
with `.` or `_` are skipped, and other files (the pre-2009 directory files, the openFDA json) are
ignored.

```
ndc/
├── product.txt, package.txt, Products_excluded.txt, ...   (the current downloads)
├── 2025-07-11/
│   ├── product.txt
│   └── package.txt
└── wayback/
    ├── ndctext/20160609215020-ndctext.zip
    ├── ndc_excluded/20191208061645-ndc_excluded.zip
    └── ...
```

Snapshots are read newest first, and the first time a code is seen is the one used - older copies
of a code that's already loaded are ignored. The version is the date of the newest snapshot, as
YYYYMMDD (the form HL7 uses to refer to an NDC distribution); `--version` is ignored. Databases
built before this have the version as YYYY-MM-DD, and the server reads that as YYYYMMDD, so they
don't need to be rebuilt. A code is active if it's listed in the newest snapshot
of its kind (finished, unfinished, compounded). Codes that aren't valid NDCs (placeholders like
`62175-XXX-37`) are left out, and counted.

**Properties** go in the `NDCProperties` table (`NDCKey`, `IsPackage`, `Name`, `Value`), named as
openFDA names them. From the text files, for every code: `spl_id`, `application_number`,
`active_ingredient`, `pharm_class`, `dea_schedule`, `listing_expiration_date` and
`ndc_exclude_flag` for products, and `marketing_start_date`, `marketing_end_date`, `sample` and
`ndc_exclude_flag` for packages. From the openFDA json, for the products in it (taken from the
newest download that has the product): `rxcui`, `spl_set_id`, `unii`, `nui`, `upc`,
`manufacturer_name`, `is_original_packager` and `pharm_class_epc/moa/cs/pe`. openFDA gives these per
label (SPL), so a product carries the rxcuis and upcs of every product on its label. The rest of the
json is the same data as product.txt and unfinished_product.txt, so it adds no codes.

**List the snapshots, in import order:**
```bash
tx-import ndc versions --source /path/to/ndc
```

### sqlite-v2 Terminology Files

The sqlite-v2 importers write a terminology file in the sqlite-v2 format: one SQLite file per
code system version, served by the sqlite-v2 providers (`loinc-v2:`, `snomed-v2:`, `rxnorm-v2:`,
`ndc-v2:`, `unii-v2:`, `cpt-v2:` and `sqlite-v2:` (any system: OMOP, ICD-11) sources in the library - see [tx/README.md](../README.md) and
[tx/sqlite-v2/README.md](../sqlite-v2/README.md) for the format and the providers). They are
separate from the importers above, whose files the other providers read.

| Command | From | To |
|---------|------|----|
| `loinc-v2` | an unzipped LOINC release | `loinc-v2:` file |
| `loinc-v2-classic` | a classic LOINC `.db` (made by `loinc` above) | `loinc-v2:` file |
| `snomed-v2` | an unzipped RF2 release (the Snapshot is used) | `snomed-v2:` file |
| `snomed-v2-from-cache` | a SNOMED CT `.cache` (made by `snomed` above) | `snomed-v2:` file |
| `rxnorm-v2` | the `rrf/` folder of an unzipped RxNorm full release | `rxnorm-v2:` file |
| `ndc-v2-classic` | a classic NDC `.db` (made by `ndc` above) | `ndc-v2:` file |
| `unii-v2-classic` | a classic UNII `.db` (made by `unii` above) | `unii-v2:` file |
| `icd11-v2-classic` | a classic ICD-11 `.db` (made by `import-icd11.js`), one of its code systems | `sqlite-v2:` file |
| `cpt-v2-classic` | a classic CPT `.db` (the file the `cpt:` source reads, as distributed; `tx/data/cpt-fragment.db` has its shape) | `cpt-v2:` file |
| `omop-v2-classic` | a classic OMOP `.db` (the vocabulary tables the `omop:` provider reads; FHIRsmith has no importer for it) | `sqlite-v2:` file |

The `-classic` and `-from-cache` importers rebuild a sqlite-v2 file from a file the other
providers use, for a release that isn't at hand any more. CPT and OMOP are distributed only as
that classic file, so `cpt-v2-classic` and `omop-v2-classic` are how their sqlite-v2 files are made.

```bash
tx-import loinc-v2 import -s /path/to/loinc_release -d ./data/loinc-2.83.db -v 2.83
tx-import loinc-v2-classic import -s ./data/loinc-2.77-a.db -d ./data/loinc-2.77.db
tx-import snomed-v2 import -s /path/to/SnomedCT_InternationalRF2 -d ./data/sct-intl-20260701.db \
  -e 900000000000207008 -v 20260701 -k /path/to/license.txt
tx-import snomed-v2-from-cache import -s ./data/sct_uk_20261021.cache -d ./data/sct-uk-20261021.db
tx-import rxnorm-v2 import -s /path/to/RxNorm_full/rrf -d ./data/rxnorm-03022026.db -v 03022026
tx-import cpt-v2-classic import -s ./data/CodeSystem-cpt-2023.db -d ./data/cpt-2023.db
tx-import omop-v2-classic import -s ./data/omop_v20240716.db -d ./data/omop-20240716.db
tx-import unii-v2-classic import -s ./data/unii_20240622.db -d ./data/unii-2024-06-22.db
tx-import icd11-v2-classic import -s ./data/icd11-2026-01.db -d ./data/icd11-mms-2026-01.db --system mms
tx-import ndc-v2-classic import -s ./data/ndc-20261117.db -d ./data/ndc-v2-20261117.db
```

**Options:** `-s, --source`, `-d, --dest`, `-v, --version` and `-y, --yes` as in
[Common Import Options](#common-import-options), with these differences:
- `--source` and `--dest` are required: these importers don't ask for them, and don't remember
  them (no configuration history)
- `-v, --version` is the release's version: the LOINC version (`2.83`), the RxNorm release
  (`MMDDYYYY`), the SNOMED CT release date (`YYYYMMDD`), the OMOP release (`YYYYMMDD`), the ICD-11
  release (`2026-01`). The `-classic` importers check it against the classic file (it defaults to
  the file's version: for NDC its NDCVersion as `YYYYMMDD`, for OMOP the last word of the `OMOP
  Extension` vocabulary's version, for UNII its UniiVersion, for CPT its `Information` version);
  `snomed-v2-from-cache` takes it from the cache
- `-y, --yes` replaces an existing destination without asking. Without it, an existing
  destination is asked about, or refused when there is no one to ask
- the earlier names `--loinc-version`, `--rxnorm-version`, `--snomed-version` and `--overwrite`
  still work
- they always report each step; `--verbose` adds the stack trace to an error. There is no
  `--no-indexes`: the indexes are part of the format
- `loinc-v2` has no `--main-only` or `--languages`: every language variant is imported

Importer-specific options:
- `snomed-v2`: `-e, --edition <module>` (required) the edition's module id; `-k, --license <file>`
  (required) a text file with the license the edition is distributed under, which the file
  carries (meta `provenance.license`; the server doesn't read it); `--version-uri <uri>` the
  version URI to record; `-l, --language <code>` the default language
- `snomed-v2-from-cache`: `--date-shift <days|auto>` days to add to every cache date (default
  `auto`, which fixes caches built east of UTC); `--force` imports a cache with known defects;
  `-k, --license <file>` the license, as for `snomed-v2`: the file carries the cache's license
  (format 21 on) unless this replaces it, and an older cache, which has none, needs it.
  `tx-import snomed-v2-from-cache inspect <file.cache ...>` checks caches for those defects
  without importing
- `rxnorm-v2`: `--atom-relationships` also stores RXNREL's atom-level rows, for `REL` / `RELA` =
  `AUI:<rxaui>` filters (a file built without it refuses them; see the format's "Per-system
  content")
- `unii-v2-classic`: no options of its own. A classic file made from a source file with a
  `Display Name` column gives each code that display; an older one (no display) takes each code's
  first name as its display, as the classic provider's expansions show it
- `icd11-v2-classic`: `--system <mms|icf|foundation>` (required) the code system of the classic
  database to write: the MMS, the ICF or the Foundation, one file each. The classic database may
  have its text index or not (it is not read)
- `ndc-v2-classic`: no options of its own. It reads the products, packages and their properties
  (`NDCProperties`) as cs-ndc.js reports them; a package's 11-digit code is accepted as a code
  (the one package it means, where several share it)
- `cpt-v2-classic`, `omop-v2-classic`: none

Each importer keeps its working tables in `<dest>.stage` and writes the new file as `<dest>.build`,
both beside the destination (so the disk needs room for them and the existing file). Only once the
new file is complete is it renamed over the destination, in one step: an import that fails or is
killed (out of memory while SNOMED CT is indexed, say) leaves an existing destination as it was. A
failure removes the stage and build files; a killed run leaves them, and the next import to the
same destination removes them first. The last thing written into a finished file is meta
`complete`: a file without it (an import or index rebuild that stopped part way, or `node
tx/importers/sqlite-v2/indexes.js <file> --drop-only`) is refused at start-up with a message to
import it again. A file of the earlier sqlite-v2 schema is refused at start-up with a message to
import it again: there is no in-place upgrade.

## Advanced Features

### Progress Tracking
All imports show detailed progress with:
- Current operation name
- Progress bar with percentage
- Items processed / total items  
- Estimated time remaining

### Validation Before Import
```bash
# Validate source files before importing
tx-import loinc validate --source /path/to/files
tx-import snomed validate --source /path/to/rf2
tx-import unii validate --source /path/to/file.txt
```

### Database Status Checking
```bash
# Check imported database statistics
tx-import loinc status --dest ./data/loinc.db
tx-import snomed status --dest ./data/snomed.cache
tx-import unii status --dest ./data/unii.db
```

### Batch Processing
```bash
# Process multiple terminologies in sequence
tx-import loinc import --yes --source /loinc --dest ./loinc.db
tx-import unii import --yes --source /unii.txt --dest ./unii.db
tx-import ndc import --yes --source /ndc --dest ./ndc.db
```

### Smart Defaults
The tool remembers your previous inputs:
- Source directories
- Destination paths  
- Version identifiers
- Import options

Recent choices appear as selectable options in interactive mode.

## Troubleshooting

### Common Issues

**1. "Module not found" errors:**
```bash
# Ensure all dependencies are installed
npm install commander inquirer chalk cli-progress sqlite3
```

**2. "Permission denied" errors:**
```bash
# Make script executable
chmod +x tx-import.js

# Check directory permissions
ls -la /path/to/source/files
```

**3. "Source directory validation failed":**
```bash
# Use validate command to check file structure
tx-import loinc validate --source /path/to/files

# Check for required files
ls -la /path/to/loinc/LoincTable/Loinc.csv
```

**4. "Database locked" errors:**
```bash
# Ensure no other processes are using the database
lsof /path/to/database.db

# Remove existing database if needed
rm /path/to/database.db
```

**5. Memory issues with large datasets:**
```bash
# Increase Node.js memory limit
node --max-old-space-size=8192 tx-import.js loinc import

# Use --no-indexes option for faster initial import
tx-import loinc import --no-indexes
```

### Debugging

**Enable verbose logging:**
```bash
tx-import loinc import --verbose
```

**Check configuration:**
```bash
tx-import config:show --terminology loinc
```

**Validate before importing:**
```bash
tx-import loinc validate --source /path/to/files
```

### Getting Help

**Command-specific help:**
```bash
tx-import loinc --help
tx-import loinc import --help
```

**List all available commands:**
```bash
tx-import list
tx-import help
```

## Performance Tips

1. **Use SSD storage** for faster I/O during imports
2. **Skip indexes initially** with `--no-indexes` for faster imports
3. **Use batch mode** with `--yes` for unattended imports  
4. **Increase Node.js memory** for large datasets
5. **Validate first** to catch issues early
6. **Monitor disk space** - some terminologies create large databases

## Database Output Formats

- **LOINC**: SQLite database with normalized tables
- **SNOMED CT**: Binary cache file optimized for fast loading
- **RxNorm**: SQLite database with RRF tables and word stems
- **UNII**: SQLite database with simple structure
- **NDC**: SQLite database supporting multiple versions
- **LOINC Subset**: File-based subset matching original structure
- **RxNorm Subset**: RRF file-based subset matching original structure
- **sqlite-v2** (`loinc-v2`, `snomed-v2`, `rxnorm-v2` and the rebuilding importers): one SQLite terminology file per code system version - [tx/sqlite-v2/README.md](../sqlite-v2/README.md)