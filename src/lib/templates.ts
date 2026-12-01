import type { MessageConfig, StudentRecord } from '../types';

export interface TemplateVars {
  parent_name: string;
  kid_name: string;
  class_name: string;
  week: string;
}

export function buildVars(
  student: Pick<StudentRecord, 'studentName' | 'parentName' | 'className'> | null,
  weekLabel: string,
): TemplateVars {
  return {
    parent_name: student?.parentName?.trim() || 'Parent',
    kid_name: student?.studentName?.trim() || 'Student',
    class_name: student?.className?.trim() || 'Class',
    week: weekLabel || 'This week',
  };
}

export function applyTemplate(template: string, vars: TemplateVars): string {
  return template
    .replaceAll('$parent_name', vars.parent_name)
    .replaceAll('$kid_name', vars.kid_name)
    .replaceAll('$class_name', vars.class_name)
    .replaceAll('$week', vars.week);
}

export function buildFullMessage(opts: {
  subject: string;
  header: string;
  body: string;
  footer: string;
  includeSubject: boolean;
}): string {
  const parts: string[] = [];
  if (opts.includeSubject && opts.subject.trim()) {
    parts.push(`Subject: ${opts.subject.trim()}`);
  }
  if (opts.header.trim()) parts.push(opts.header.trim());
  if (opts.body.trim()) parts.push(opts.body.trim());
  if (opts.footer.trim()) parts.push(opts.footer.trim());
  return parts.join('\n\n');
}

export function resolveConfigDefaults(
  config: MessageConfig,
  student: Pick<StudentRecord, 'studentName' | 'parentName' | 'className'> | null,
  weekLabel: string,
) {
  const vars = buildVars(student, weekLabel);
  return {
    subject: applyTemplate(config.subjectTemplate, vars),
    header: applyTemplate(config.headerTemplate, vars),
    footer: applyTemplate(config.footerTemplate, vars),
  };
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.left = '-9999px';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      return true;
    } catch {
      return false;
    }
  }
}
