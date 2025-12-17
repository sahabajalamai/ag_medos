# Security Incident Response Plan

## HIPAA Breach Notification Requirements

**Timeline:**

- **60 days**: Maximum time to notify OCR (Office for Civil Rights)
- **60 days**: Maximum time to notify affected individuals
- **Without unreasonable delay**: Preferred notification time

## Incident Classification

### Severity 1: PHI Breach (Critical)

- **Definition**: ANY unauthorized acquisition, access, use, or disclosure of PHI
  - Presumed breach unless 4-factor risk assessment proves low probability of compromise (see Phase 2.5)
  - Includes breaches of any size (<500 or ≥500 records)
  - Breach = acquisition, access, use, or disclosure not permitted under HIPAA Privacy Rule
- **Examples**:
  - Database breach (any size)
  - Ransomware attack
  - Insider theft or unauthorized snooping
  - Lost/stolen unencrypted device containing PHI
  - Misdirected email/fax/mail containing PHI
  - Improper disposal of PHI (e.g., unsecured trash)
- **Response Time**: Immediate (24/7 on-call)

### Severity 2: Security Vulnerability (High)

- **Definition**: Potential for PHI access, but not confirmed
- **Examples**: Unpatched CVE, misconfigured S3 bucket
- **Response Time**: Within 4 hours (business hours)

### Severity 3: Policy Violation (Medium)

- **Definition**: Security policy breach without PHI exposure
- **Examples**: Weak password, failed background check
- **Response Time**: Within 24 hours

## Response Procedure

### Phase 1: Detection & Containment (0-1 hour)

1. **Detect** (automated alerts via CloudWatch, Sentry)
2. **Verify** incident is real (not false positive)
3. **Activate** incident response team:
   - Incident Commander (CTO/CISO)
   - Technical Lead (Senior Engineer)
   - Legal Counsel
   - Privacy Officer
4. **Contain** breach:

```bash
   # Revoke all API keys
   aws iam list-access-keys | xargs aws iam delete-access-key

   # Enable AWS GuardDuty
   aws guardduty create-detector --enable

   # Lock down security groups
   aws ec2 modify-security-group-rules --group-id sg-xxx --ingress-rules []
```

### Phase 2: Investigation (1-24 hours)

1. **Scope** the breach:
   - How many records exposed?
   - What PHI fields compromised?
   - Duration of exposure?
   - Geographic location of affected individuals (for state law compliance)
2. **Preserve evidence** (CRITICAL for legal/forensic analysis):

**DO NOT**:

- Shut down affected systems (may destroy RAM evidence)
- Delete logs or modify files
- Notify suspected insider threats before evidence is secured

**DO**:

```bash
   # Export audit logs
   aws s3 cp s3://medos-audit-logs/ ./evidence/ --recursive

   # Export CloudTrail logs
   aws cloudtrail lookup-events --start-time 2025-12-01 > cloudtrail.json

   # Create forensic disk image (if applicable)
   sudo dd if=/dev/sda of=/mnt/evidence/disk.img bs=4M status=progress

   # Hash for integrity verification
   sha256sum /mnt/evidence/disk.img > /mnt/evidence/disk.img.sha256
```

3. **Chain of custody**: Document who accessed evidence, when, and why
4. **Legal hold**: Preserve all related communications (email, Slack, etc.)
5. **Root cause analysis**:
   - Was it malicious or accidental?
   - Which vulnerability was exploited?
   - Could it have been prevented?

### Phase 2.5: Risk Assessment (Required by HIPAA)

**HIPAA Requirement**: Conduct 4-factor risk assessment per 45 CFR § 164.402 to determine if breach notification is required.

#### 4-Factor Risk Assessment

1. **Nature and extent of PHI involved**
   - What types of PHI? (Name, DOB, SSN, diagnosis, treatment info, financial data)
   - How sensitive is the information?
   - Could it lead to identity theft or harm?

2. **Unauthorized person who accessed PHI**
   - Internal employee vs. external attacker?
   - What is the likelihood they viewed/retained the PHI?
   - Do they have malicious intent?

3. **Was PHI actually acquired or viewed?**
   - Evidence of actual access vs. potential access?
   - Was data encrypted, redacted, or otherwise protected?
   - Can we confirm data was not viewed?

4. **Extent of risk mitigation**
   - Was data recovered before viewing?
   - Were technical safeguards in place that prevented harm?
   - Did recipient provide written confirmation of deletion?

**Outcome**:

- **LOW risk** (all 4 factors indicate minimal probability of compromise): Breach notification may NOT be required
- **Any uncertainty**: Presume breach notification IS required
- **Document decision thoroughly** with detailed justification for each factor

### Phase 3: Notification (24-60 days)

**HIPAA Notification Thresholds:**

- **<500 individuals**: Notify OCR within 60 days of the END of the calendar year (annual log submission)
- **≥500 individuals**: Notify OCR within 60 days of breach discovery via OCR Breach Portal
- **Media notification**: Required if ≥500 individuals in same state/jurisdiction
- **All breaches**: Notify affected individuals within 60 days of discovery

**Timeline starts from "discovery date"** = date breach was first known OR should have been known by exercising reasonable diligence

#### Business Associate Breach Notification

**If MedOS is a Business Associate:**

- **Notify Covered Entity**: Within 60 days of discovering breach
- **Provide**:
  - Identification of each affected individual
  - Description of breach (what, when, how)
  - Types of PHI involved
  - Recommended mitigation steps

**If breach is discovered by a Business Associate of MedOS:**

- **BA must notify MedOS**: Within 60 days of discovery
- **MedOS then notifies**: Affected individuals and OCR (if applicable) within 60 days of receiving BA notification

#### Individual Notification Methods

**Primary Method**: Written notice via first-class mail (or email if individual agreed to electronic notice)

**Substitute Notice** (when contact info unavailable for ≥10 individuals):

- **Conspicuous posting**: On MedOS homepage for 90 days
- **Major media notice**: In geographic areas where affected individuals likely reside
- **Toll-free number**: Active for 90 days

**Substitute Notice Template** (for web/media):

```
"MedOS is notifying individuals of a data security incident that may have affected
their protected health information. If you were a patient between [DATE RANGE],
please call [TOLL-FREE NUMBER] for more information."
```

**Individual Notification Template:**

```
Subject: Important Notice - Data Security Incident

Dear [Patient Name],

We are writing to inform you of a data security incident that may have
affected your protected health information (PHI).

What Happened:
On [DATE], we discovered that [DESCRIPTION OF INCIDENT].

What Information Was Involved:
The following information may have been accessed:
- [LIST SPECIFIC PHI FIELDS: Name, DOB, Medical Record Number, Diagnosis, etc.]

What We Are Doing:
- We immediately [CONTAINMENT ACTIONS TAKEN]
- We have notified the U.S. Department of Health and Human Services
- We have [notified law enforcement / engaged cybersecurity experts]
- We are offering [REMEDIATION: 12 months free credit monitoring, etc.]

What You Can Do:
- [RECOMMENDED ACTIONS: Monitor credit reports, place fraud alert, etc.]
- Review the enclosed "Steps You Can Take" document

For More Information:
Contact our Privacy Officer at:
- Email: privacy@medos.health
- Phone: 1-800-XXX-XXXX (toll-free, Mon-Fri 9am-5pm ET)
- Mail: MedOS Privacy Officer, [ADDRESS]

We sincerely apologize for this incident and any inconvenience it may cause.

Sincerely,
[CEO/Privacy Officer Name]
MedOS
```

### Phase 4: Remediation (Ongoing)

1. **Patch** the vulnerability that caused the breach
2. **Update** security policies and procedures
3. **Retrain** affected staff members
4. **Document** lessons learned in post-mortem
5. **Implement** additional safeguards to prevent recurrence
6. **Monitor** for similar incidents

---

## Breach Notification Exceptions

Notification NOT required if breach falls under these exceptions:

### Exception 1: Unintentional Access by Workforce

- **Criteria**:
  - Unintentional access by workforce member
  - Acting in good faith within scope of authority
  - No further use or disclosure of PHI
- **Example**: Nurse accidentally opens wrong patient chart, immediately closes it without reading

### Exception 2: Inadvertent Disclosure Within Organization

- **Criteria**:
  - Inadvertent disclosure from one authorized person to another at same organization
  - Both have same level of access authorization
  - No further use or disclosure of PHI
- **Example**: Doctor discusses patient with wrong colleague, both have equivalent access privileges

### Exception 3: Good Faith Belief PHI Not Retained

- **Criteria**:
  - Good faith belief that unauthorized person could not have retained the information
  - Preferably confirmed in writing by recipient
- **Example**: Misdirected email immediately deleted by recipient (confirmed via signed attestation)

**CRITICAL**: Document all exceptions with detailed risk assessment justifying the decision.

---

## Incident Response Contacts

### Internal Team

- **Privacy Officer**: [Name], privacy@medos.health, [24/7 Phone]
- **Incident Commander (CTO/CISO)**: [Name], [Email], [Phone]
- **Legal Counsel**: [Law Firm Name], [Attorney Name], [Phone]
- **Technical Lead**: [Senior Engineer Name], [Email], [Phone]

### External Contacts

- **OCR Breach Portal**: https://ocrportal.hhs.gov/ocr/breach/wizard_breach.jsf
- **OCR Phone**: 1-800-368-1019
- **FBI Cyber Division**: [Local Field Office], https://www.ic3.gov
- **Cyber Insurance**: [Carrier Name], Policy #[XXX], Claims Phone: [XXX]
- **Forensics Firm**: [Firm Name], [24/7 Emergency Line]

### State Attorneys General

**Note**: Breaches affecting state residents may require notification to state AG

- Maintain updated list of state AG contact information
- Consult legal counsel for multi-state breaches

---

## State-Specific Requirements

> [!WARNING]
> Many states have breach notification laws stricter than HIPAA

**States with shorter notification timelines** (examples):

- **California**: Notification without unreasonable delay (stricter than 60 days)
- **Florida**: 30 days for breaches affecting >500 residents
- **Massachusetts**: "As soon as practicable and without unreasonable delay"
- **New York**: "Without unreasonable delay" (SHIELD Act)

**Action Required**:

1. Identify states where affected individuals reside
2. Consult legal counsel to determine applicable state laws
3. Follow the MOST STRINGENT timeline if multiple laws apply
4. Notify state Attorneys General as required by state law

## Compliance Checklist

### Immediate Actions (0-24 hours)

- [ ] Incident log created (immutable audit trail with timestamps)
- [ ] Incident response team activated
- [ ] Breach contained and systems secured
- [ ] Evidence preserved with chain of custody
- [ ] 4-factor risk assessment initiated

### Notification Requirements (within 60 days)

- [ ] Risk assessment completed and documented
- [ ] Affected individuals notified (within 60 days of discovery)
- [ ] OCR notified via Breach Portal (if ≥500 individuals)
- [ ] OCR annual log updated (if <500 individuals)
- [ ] Business Associates notified (if applicable)
- [ ] Media notification issued (if ≥500 in same state)
- [ ] State Attorneys General notified (as required by state law)

### Optional/Conditional Actions

- [ ] Law enforcement notified (if criminal activity suspected)
- [ ] Cyber insurance carrier notified (claim filed if applicable)
- [ ] Substitute notice posted (if contact info unavailable for ≥10 individuals)

### Post-Incident (within 30 days of resolution)

- [ ] Post-mortem completed with root cause analysis
- [ ] Security enhancements implemented
- [ ] Policies and procedures updated
- [ ] Staff retrained on lessons learned
- [ ] Incident response plan updated based on findings
