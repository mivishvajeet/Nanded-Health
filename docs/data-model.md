# Data model and evidence rules

Core entities: geography, geography_name, boundary_version, facility, facility_location_evidence, service, facility_service_evidence, source, observation, disease_event and event_facility_role.

Geography types remain separate: district, taluka, municipal corporation, TB programme reporting unit, revenue village, habitation/tanda, gram panchayat and urban ward. Names and codes are versioned; codes are stored as strings to preserve leading zeroes.

Observation status is one of reported, reported_zero, missing, suppressed, pending_verification, not_applicable or withheld. Measure class distinguishes clinical activity, programme notification, survey estimate, modelled estimate, programme enrolment, facility capacity and service mandate.

Never allocate district or taluka totals to villages. Never infer zero from absent reports. Compare only matching indicator, unit, period and reporting coverage. A facility point requires coordinate evidence. Travel time requires a validated routing model. Do not expose person-level data or risky small-area cross-filters.