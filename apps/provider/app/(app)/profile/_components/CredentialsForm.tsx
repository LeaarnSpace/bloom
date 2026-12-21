"use client";

import {
  Alert,
  Avatar,
  ButtonLink,
  ButtonRow,
  Card,
  FieldRow,
  FormSectionLabel,
  Icon,
  ImageCropField,
  SelectField,
  type SelectOptions,
  SubmitButton,
  TextAreaField,
  TextField,
  UploadZone,
} from "@bloom/app-ui";
import type { ReactNode } from "react";
import {
  DOC_ACCEPT,
  FieldError,
  FileActions,
  IMAGE_ACCEPT,
  LOGO_CROP,
  UploadStatus,
  useAutoSaveForm,
} from "@/app/_components/FormParts";
import { PROVIDER_LIMITS, type FormState } from "@bloom/core";
import f from "@/app/_components/formParts.module.css";
import s from "./profile.module.css";

export interface StoredDoc {
  name: string;
}

export interface CredentialsValues {
  name: string;
  yearsExperience: string;
  experienceSummary: string;
  qualifications: { id: string; title: string; file: StoredDoc }[];
  logo?: StoredDoc & { src: string };
  cacNumber: string;
  businessType: string;
  cacCertificate?: StoredDoc;
  cacStatus?: string;
  safetyPolicy?: StoredDoc;
}

function DocRow({
  title,
  meta,
  actions,
  error,
}: {
  title: ReactNode;
  meta: ReactNode;
  actions: ReactNode;
  error?: string;
}) {
  return (
    <div>
      <div className={s.docRow}>
        <span className={s.docTile}>
          <Icon name="award" />
        </span>
        <span className={s.docText}>
          <span className={s.docTitle}>{title}</span>
          <span className={s.docMeta}>{meta}</span>
        </span>
        <span className={s.docActions}>{actions}</span>
      </div>
      <FieldError>{error}</FieldError>
    </div>
  );
}

// Figma 439:9277 "Form" (credentials) and 1209:181 (editing). Picking a file
// saves straight away, so uploads never wait for the final button.
export function CredentialsForm({
  action,
  initial,
  editing,
  options,
}: {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  initial: CredentialsValues;
  editing: boolean;
  options: { years: SelectOptions; businessTypes: SelectOptions };
}) {
  const { state, formAction, version, stay, v, e, autoSave, saveFile } = useAutoSaveForm(action, initial);
  const fileActions = (name: string, label: string, removeIntent: string) => (
    <FileActions label={label} name={name} accept={DOC_ACCEPT} removeIntent={removeIntent} onPick={autoSave} />
  );

  return (
    <Card key={version} variant="form" as="form" action={formAction} noValidate className={s.form}>
      {/* Default submitter for file auto-save; Enter in a field also just saves. */}
      <button ref={stay} type="submit" name="intent" value="stay" hidden />
      {editing && (
        <Alert tone="info">
          You are editing details you already submitted. Changes save to your profile and nothing else is reset.
        </Alert>
      )}
      <SelectField
        label="Years of experience"
        name="yearsExperience"
        defaultValue={v.yearsExperience}
        error={e.yearsExperience}
        options={options.years}
        placeholder="Choose"
      />
      <TextAreaField
        label="Experience summary"
        name="experienceSummary"
        defaultValue={v.experienceSummary}
        error={e.experienceSummary}
        maxLength={PROVIDER_LIMITS.experienceSummary.max}
        placeholder="Your coaching or teaching background, in a sentence or two."
      />

      <hr className={f.divider} />
      <FormSectionLabel>
        <span id="qualifications" className={s.anchor}>
          QUALIFICATIONS
        </span>
      </FormSectionLabel>
      {initial.qualifications.map((q) => (
        <DocRow
          key={q.id}
          title={q.title}
          meta={<>Uploaded&nbsp;&nbsp;·&nbsp;&nbsp;{q.file.name}</>}
          error={e[`qual:${q.id}`]}
          actions={fileActions(`replace:${q.id}`, q.title, `remove-qual:${q.id}`)}
        />
      ))}
      <details className={f.addBox} open={!!e.newQual || undefined}>
        <summary>
          <Icon name="plus" size={15} strokeWidth={1.6} />
          Add a qualification
        </summary>
        <div className={f.addBody}>
          <TextField
            label="Qualification"
            name="newQualTitle"
            defaultValue={state.values?.newQualTitle}
            placeholder="Lifeguard certification"
            maxLength={80}
          />
          <UploadZone label="Choose the certificate (PDF or image)" name="newQualFile" accept={DOC_ACCEPT} />
          <UploadStatus name="newQualFile" />
          <FieldError>{e.newQual}</FieldError>
          <div>
            <SubmitButton name="intent" value="add-qualification" variant="secondary" size="sm">
              Add qualification
            </SubmitButton>
          </div>
        </div>
      </details>

      <hr className={f.divider} />
      <FormSectionLabel>
        <span id="logo" className={s.anchor}>
          LOGO
        </span>
      </FormSectionLabel>
      <ImageCropField
        name="logo"
        label="logo"
        layout="square"
        {...LOGO_CROP}
        accept={IMAGE_ACCEPT}
        current={initial.logo}
        placeholder={<Avatar name={initial.name} size={72} />}
        onPicked={saveFile}
        status={<UploadStatus name="logo" />}
      />
      <FieldError>{e.logo}</FieldError>

      <hr className={f.divider} />
      <FormSectionLabel>
        <span id="cac" className={s.anchor}>
          CAC VERIFICATION
        </span>
      </FormSectionLabel>
      <FieldRow>
        <TextField
          label="CAC registration number"
          name="cacNumber"
          defaultValue={v.cacNumber}
          error={e.cacNumber}
          placeholder="RC 1234567"
        />
        <SelectField
          label="Business type"
          name="businessType"
          defaultValue={v.businessType}
          error={e.businessType}
          options={options.businessTypes}
          placeholder="Choose"
        />
      </FieldRow>
      {initial.cacCertificate ? (
        <DocRow
          title="CAC certificate"
          meta={
            <>
              Uploaded&nbsp;&nbsp;·&nbsp;&nbsp;{initial.cacCertificate.name}
              {initial.cacStatus && <>&nbsp;&nbsp;·&nbsp;&nbsp;{initial.cacStatus}</>}
            </>
          }
          error={e.cacCertificate}
          actions={fileActions("cacCertificate", "CAC certificate", "remove-cac-cert")}
        />
      ) : (
        <>
          <UploadZone
            label="Upload your CAC certificate (PDF or image)"
            name="cacCertificate"
            accept={DOC_ACCEPT}
            onChange={autoSave}
          />
          <UploadStatus name="cacCertificate" />
          <FieldError>{e.cacCertificate}</FieldError>
        </>
      )}

      {editing && (
        <>
          <hr className={f.divider} />
          <FormSectionLabel>
            <span id="safety" className={s.anchor}>
              SAFETY POLICY (OPTIONAL)
            </span>
          </FormSectionLabel>
          {initial.safetyPolicy ? (
            <DocRow
              title="Safety policy"
              meta={<>Uploaded&nbsp;&nbsp;·&nbsp;&nbsp;{initial.safetyPolicy.name}</>}
              error={e.safetyPolicy}
              actions={fileActions("safetyPolicy", "safety policy", "remove-safety")}
            />
          ) : (
            <>
              <UploadZone
                label="Upload your safety policy (PDF)"
                name="safetyPolicy"
                accept={DOC_ACCEPT}
                onChange={autoSave}
              />
              <UploadStatus name="safetyPolicy" />
              <FieldError>{e.safetyPolicy}</FieldError>
            </>
          )}
        </>
      )}

      {state.message && <Alert title={state.message} />}
      <ButtonRow stack>
        {editing ? (
          <>
            <SubmitButton name="intent" value="save">
              Save and return to preview
            </SubmitButton>
            <ButtonLink href="/profile/preview" variant="secondary">
              Cancel
            </ButtonLink>
          </>
        ) : (
          <>
            <SubmitButton name="intent" value="submit">
              Submit for verification
            </SubmitButton>
            <SubmitButton name="intent" value="back" variant="secondary" formNoValidate>
              Back
            </SubmitButton>
          </>
        )}
      </ButtonRow>
    </Card>
  );
}
