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
   ./tx-import.js loinc-v2 --help
   ```

3. **Import UNII data (interactive):**
   ```bash
   ./tx-import.js unii import
   ```

4. **Import with parameters (non-interactive):**
   ```bash
   ./tx-import.js loinc-v2 import \
     --source /path/to/loinc/files \
     --dest ./data/loinc-2.83.db \
     --version 2.83 \
     --yes
   ```

5. **Bring an existing ICD-11 database's text index up to date** (what text filters search, by the
   rules in [Text filters](../README.md#text-filters); needed since FHIRsmith 1.0.3), without
   importing again. Run it while no server has the file open:
   ```bash
   node tx/importers/import-icd11.js --text-index-only --dest ./data/icd11.db
   ```

## Available Terminologies

| Terminology | Command | Description | Duration |
|------------|---------|-------------|----------|
| **LOINC** | `loinc-v2` | Logical Observation Identifiers Names and Codes, as a sqlite-v2 file - see [LOINC Import](#loinc-import) | varies |
| **SNOMED CT** | `snomed-v2` | SNOMED Clinical Terms, as a sqlite-v2 file - see [SNOMED CT Import](#snomed-ct-import) | varies |
| **RxNorm** | `rxnorm-v2` | Prescribable drug nomenclature (NLM), as a sqlite-v2 file - see [RxNorm Import](#rxnorm-import) | 15-45 min |
| **RxNorm Subset** | `rxnorm-subset` | Create RxNorm subsets for testing | 10-30 min |
| **UNII** | `unii` | Unique Ingredient Identifier (FDA) | 15-45 min |
| **NDC** | `ndc` | National Drug Code Directory | 30-90 min |
| **sqlite-v2 files** | `loinc-v2`, `snomed-v2`, `rxnorm-v2`, `cpt-v2`, `cpt-v2-classic`, `icd11-v2-classic`, `ndc-v2-classic`, `omop-v2`, `omop-v2-classic`, `unii-v2-classic` | LOINC, SNOMED CT, RxNorm, CPT, ICD-11, NDC, OMOP and UNII as sqlite-v2 terminology files - see [sqlite-v2 Terminology Files](#sqlite-v2-terminology-files) | varies |

## Common Commands

To import:

```bash
tx-import loinc-v2 import -s /path/to/loinc_release -d ./data/loinc-2.83.db -v 2.83
tx-import snomed-v2 import -s /path/to/rf2 -d ./data/sct-intl-20260701.db -e 900000000000207008 -v 20260701 -k /path/to/license.txt
tx-import rxnorm-v2 import -s /path/to/RxNorm_full_MMDDYYYY/rrf -d ./data/rxnorm-MMDDYYYY.db -v MMDDYYYY
tx-import unii import
tx-import ndc import
tx-import rxnorm-subset subset
```

See additional commands below. 

## Basic Functionality

* LOINC: Import from a full Download (all files, including accessories), into a sqlite-v2 file
* SNOMED: Import from a full snapshot download (RF2), into a sqlite-v2 file
* RxNorm: Import from RxNorm Full Monthly Release (RRF files), into a sqlite-v2 file
* UNII: Import from a set of past downloads (see discussion below about UNII)
* NDC: import from NDC downloads

In addition, there's functionality to create test subsets for RxNorm.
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
tx-import config:show --terminology ndc
```

### Clear Configuration
```bash
# Clear config for specific terminology
tx-import config:clear --terminology ndc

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

LOINC is imported into a sqlite-v2 file with `loinc-v2` (see
[sqlite-v2 Terminology Files](#sqlite-v2-terminology-files) for its options):

```bash
tx-import loinc-v2 import \
  --source /path/to/loinc_distribution \
  --dest ./data/loinc-2.83.db \
  --version 2.83 \
  --yes
```

Every language variant in the release is imported.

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

### SNOMED CT Import

SNOMED CT is imported from an RF2 release into a sqlite-v2 file with `snomed-v2` (see
[sqlite-v2 Terminology Files](#sqlite-v2-terminology-files) for its options):

```bash
tx-import snomed-v2 import \
  --source /path/to/rf2/files \
  --dest ./data/sct-intl-20260701.db \
  --edition 900000000000207008 \
  --version 20260701 \
  --license /path/to/license.txt \
  --yes
```

**License:** `--license` is required: a text file with the license the edition is distributed
under (for the tx-ecosystem test subset, its `license.txt`). The file carries it, so that it goes
wherever the file goes; the server doesn't read it.

**Extensions distributed without their base** (`-b, --base <dir>`): some national release
centres distribute only their own modules' rows, not the edition they extend. Import one with
`--source` the extension's RF2 release and `--base` the unzipped RF2 release of the edition it
extends (the International Edition, usually; the release the extension's module dependencies
name). The base's Snapshot is read first, then the extension's; where the extension has a row
for a component the base has too (a concept, description, relationship, reference set member...),
the extension's row is the one that counts. `--edition`, `--version` and `--license` are the
extension's. The extension need not have every table (a translation may have only descriptions
and language reference sets). An extension imported without its base is short of most of its
content; the importer warns when descriptions or relationships refer to concepts it wasn't given.

```bash
tx-import snomed-v2 import \
  --source /path/to/SnomedCT_NationalExtensionRF2 \
  --base /path/to/SnomedCT_InternationalRF2 \
  --dest ./data/sct-xx-20260930.db \
  --edition <the extension's module id> \
  --version 20260930 \
  --license /path/to/license.txt
```

**Editions** (`--edition`, the edition's module id), for example:
- International (900000000000207008)
- US Edition (731000124108)
- UK Edition (83821000000107)
- Australian Edition (32506021000036107)

**Required RF2 Structure** (the Snapshot is used):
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
`rxnorm-v2:<file>` (or `rxnorm:<file>`, the same source type; the classic RxNorm importer and
the database it made are gone: the sqlite-v2 provider serves RxNorm). The command and its options are under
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
| `snomed-v2` | an unzipped RF2 release (the Snapshot is used) | `snomed-v2:` file |
| `rxnorm-v2` | the `rrf/` folder of an unzipped RxNorm full release | `rxnorm-v2:` file |
| `cpt-v2` | an unzipped AMA CPT release (the folder that holds `Current Format`), as distributed, from 2024 on | `cpt-v2:` file |
| `ndc-v2-classic` | a classic NDC `.db` (made by `ndc` above) | `ndc-v2:` file |
| `unii-v2-classic` | a classic UNII `.db` (made by `unii` above) | `unii-v2:` file |
| `icd11-v2-classic` | a classic ICD-11 `.db` (made by `import-icd11.js`), one of its code systems | `sqlite-v2:` file |
| `cpt-v2-classic` | a classic CPT `.db` (the file the retired `cpt:` source read; `tx/data/cpt-fragment.db` has its shape) | `cpt-v2:` file |
| `omop-v2` | an unzipped OMOP vocabulary download from Athena (CDM v5: `CONCEPT.csv`, `CONCEPT_RELATIONSHIP.csv`...) | `sqlite-v2:` file |
| `omop-v2-classic` | a classic OMOP `.db` (the vocabulary tables the `omop:` provider reads; FHIRsmith has no importer for it) | `sqlite-v2:` file |

The `-classic` importers rebuild a sqlite-v2 file from a file the other
providers use, for a release that isn't at hand any more. `omop-v2` reads the Athena download:
it stages the files as the classic OMOP db (`<dest>.athena-stage`, beside the destination, removed
when the import ends) and builds the file from that as `omop-v2-classic` does, so the two give the
same file for the same release. Besides the code system, the file has OMOP's own maps, from the
`Maps to` and `Maps to value` relationships (with the predicates of
`CONCEPT_RELATIONSHIP_METADATA`): `.../ConceptMap/maps-to` and `maps-to-value`, OMOP concept to
OMOP concept, and `.../ConceptMap/<vocabulary>-maps-to-<vocabulary>` between two of the
vocabularies OMOP has a URI for (ICD-10-CM to SNOMED CT, say: `44819098-maps-to-44819097`); see
[tx/sqlite-v2/README.md](../sqlite-v2/README.md) "Implicit maps". CPT4 concepts are in the
download without their names until Athena's `cpt.sh` is run with a UMLS API key (which adds them to
`CONCEPT.csv`); without that, the file has no CPT4 concepts.

`omop-v2 --seeds <file>` imports a cut of the release instead of all of it: the concept_ids in the
file (one a line, `#` starts a comment: the OMOP test extract's `omop-seeds.txt`), closed as the
extract's generator (`make-omop-subset.py`) closes them: their ancestors (`CONCEPT_ANCESTOR`, which
a cut needs), their `Maps to` targets and `Mapped from` sources, to a fixed point, and the concepts
behind every domain, vocabulary, concept class, relationship and synonym language; less placeholder
`Mapped from` sources and SPL and NDC concepts no seed names. `-v` is then the cut's label (the
tx-ecosystem tests use `20240716`), not checked against the release. A seed the release doesn't have
is refused: the extract needs CVX, ICD10, ICD10PCS, PCORNet, EORTC QLQ and Specimen Type in the
Athena download, besides the default vocabularies. CPT is imported from the AMA's release
by `cpt-v2`; `cpt-v2-classic` is for the classic CPT files made before it (by org.hl7.fhir.core's
`CPTImporter`), which have no deleted codes and no Spanish descriptors. Both write CPT as
[Using CPT with HL7 Standards](https://terminology.hl7.org/CPT.html) describes it (see `cpt-v2` below).

```bash
tx-import loinc-v2 import -s /path/to/loinc_release -d ./data/loinc-2.83.db -v 2.83
tx-import snomed-v2 import -s /path/to/SnomedCT_InternationalRF2 -d ./data/sct-intl-20260701.db \
  -e 900000000000207008 -v 20260701 -k /path/to/license.txt
tx-import rxnorm-v2 import -s /path/to/RxNorm_full/rrf -d ./data/rxnorm-03022026.db -v 03022026
tx-import cpt-v2 import -s "/path/to/2027 CPT Standard Annual Update" -d ./data/cpt-2027.db -v 2027
tx-import cpt-v2 import -s "/path/to/2027 CPT Standard Annual Update" -d ./data/cpt-2027-fragment.db -v 2027 --fragment
tx-import cpt-v2-classic import -s ./data/CodeSystem-cpt-2023.db -d ./data/cpt-2023.db
tx-import omop-v2 import -s /path/to/athena/vocabulary_download_v5 -d ./data/omop-20260202.db
tx-import omop-v2 import -s /path/to/athena/vocabulary_download_v5 -d ./data/omop-fragment.db --seeds omop-seeds.txt -v 20240716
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
  Extension` vocabulary's version, for UNII its UniiVersion, for CPT its `Information` version)
- `-y, --yes` replaces an existing destination without asking. Without it, an existing
  destination is asked about, or refused when there is no one to ask
- the earlier names `--loinc-version`, `--rxnorm-version`, `--snomed-version` and `--overwrite`
  still work
- they always report each step; `--verbose` adds the stack trace to an error. There is no
  `--no-indexes`: the indexes are part of the format
- `loinc-v2` has no options to choose languages: every language variant is imported

Importer-specific options:
- `snomed-v2`: `-e, --edition <module>` (required) the edition's module id; `-k, --license <file>`
  (required) a text file with the license the edition is distributed under, which the file
  carries (meta `provenance.license`; the server doesn't read it); `--version-uri <uri>` the
  version URI to record; `-l, --language <code>` the default language; `-b, --base <dir>` for an
  extension distributed without the edition it extends, that edition's unzipped RF2 release (see
  [SNOMED CT Import](#snomed-ct-import))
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
- `cpt-v2`: `--fragment` writes only the few codes HL7 may publish, as content `fragment`: the
  public file a `cpt-v2:full.db|fragment.db` source falls back to (the destination's name must say
  `fragment`, and only a fragment's may). `-v, --version` is required: `2027` for the annual release,
  `2027-1` for its first update (a request for version `2027` is answered by either). The release
  is read as it is distributed: the copyright notice at the top of each file is skipped, and the
  columns are found by name. It reads `ConsolidatedCodeList.txt`, `ClinicianDescriptor.txt`,
  `Modifiers.txt` and `Historically Deleted Codes.txt` (the deleted codes, inactive; releases before
  2025 have none) from `Current Format/Primary Data Files`, found by name anywhere under the source.
  The file is CPT as [Using CPT with HL7 Standards](https://terminology.hl7.org/CPT.html) describes
  it, with a few additions where that page says nothing:
  - `kind`: `cat-I`, `cat-II`, `cat-III`, `pla`, `amaaa`, `mod`, and `mod-hcpcs` for a HCPCS Level II
    modifier (an addition); an expression is `expression`. The deleted immunization administration
    codes (`0001A`) are `cat-I`
  - the modifier properties `mod-cat-I-and-III`, `mod-cat-II`, `mod-aps`, `mod-hou`, and `inactive`
  - display: a code's long descriptor, a modifier's name (its description is the definition). The
    other descriptors are designations whose use is their type (an addition), `medium`, `short`,
    `consumer`, `clinician` in `http://terminology.hl7.org/CodeSystem/cpt-descriptor-type`; the
    Spanish consumer descriptor is `consumer` in language `es`
  - filters: `kind` (`=`, `in`, `not-in`), the four `mod-*` (`=`), `code in` ranges, and `modifier`
    and `modified` (additions: `modified = false` closes a value set to expressions)
  - the copyright statement of the page, with the year before the release's
  - not imported, until the page has something for them: the telemedicine codes (Appendix P, which
    a release has only as a PDF) and the orthopoxvirus codes
- `cpt-v2-classic`, `omop-v2`, `omop-v2-classic`: none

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
tx-import unii validate --source /path/to/file.txt
tx-import ndc validate --source /path/to/ndc
```

### Database Status Checking
```bash
# Check imported database statistics
tx-import unii status --dest ./data/unii.db
tx-import ndc status --dest ./data/ndc.db
```

### Batch Processing
```bash
# Process multiple terminologies in sequence
tx-import loinc-v2 import --yes --source /loinc --dest ./loinc.db --version 2.83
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
tx-import ndc validate --source /path/to/files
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
node --max-old-space-size=8192 tx-import.js snomed-v2 import ...

# Use --no-indexes option for faster initial import (classic importers)
tx-import ndc import --no-indexes
```

### Debugging

**Enable verbose logging:**
```bash
tx-import loinc-v2 import ... --verbose
```

**Check configuration:**
```bash
tx-import config:show --terminology ndc
```

**Validate before importing:**
```bash
tx-import ndc validate --source /path/to/files
```

### Getting Help

**Command-specific help:**
```bash
tx-import loinc-v2 --help
tx-import loinc-v2 import --help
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

- **UNII**: SQLite database with simple structure
- **NDC**: SQLite database supporting multiple versions
- **RxNorm Subset**: RRF file-based subset matching original structure
- **sqlite-v2** (LOINC, SNOMED CT and RxNorm: `loinc-v2`, `snomed-v2`, `rxnorm-v2`; and the rebuilding importers): one SQLite terminology file per code system version - [tx/sqlite-v2/README.md](../sqlite-v2/README.md)