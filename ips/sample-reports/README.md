# Sample IPS reports

Report definitions for the IPS module's [reports](../readme.md#reports), in the format the report page downloads
(`title`, `description`, `source`, `view`, `statements`). Each makes a table of the codes of one resource type, one row
per coding (a concept with no coding still gets a row, with its text, so the "Not Coded" statement can find it), with
the other coded elements of the resource as `X_system` / `X_code` columns (the first coding).

| File | Table | Rows from |
| --- | --- | --- |
| report-allergy_codings.json | allergy_codings | AllergyIntolerance.code |
| report-procedure_codings.json | procedure_codings | Procedure.code |
| report-observation_codings.json | observation_codings | Observation.code |
| report-observation_component_codings.json | observation_component_codings | Observation.component.code |
| report-medication_codings.json | medication_codings | Medication.code |
| report-medication_request_codings.json | medication_request_codings | MedicationRequest.medication |
| report-medication_statement_codings.json | medication_statement_codings | MedicationStatement.medication |

Every report has the statements Frequency of Systems, Most Common Codes, Not Coded and Codings per Concept, and some
have more (units and coded values for observations, reaction manifestations for allergies, routes for medications).

Medications: `resolve()` isn't one of the functions SQL on FHIR requires, and the runner doesn't offer it, so a
`medicationReference` is kept as `medication_key` (`getReferenceKey(Medication)`), and the statements join it to
`medication_codings.resource_key`. So **make the Medication Codes report first**: a statement is checked against the
tables that exist when it is saved.
