import * as fs from 'fs';

interface LintMessage {
  line: number;
  column: number;
  severity: number;
  message: string;
  ruleId: string;
}

interface LintResult {
  filePath: string;
  errorCount: number;
  warningCount: number;
  messages: LintMessage[];
}

try {
  const content = fs.readFileSync('report.json', 'utf8');
  const results: LintResult[] = JSON.parse(content);
  let output = '';
  results.forEach((result) => {
    if (result.errorCount > 0 || result.warningCount > 0) {
      output += `\nFile: ${result.filePath}\n`;
      result.messages.forEach((msg) => {
        output += `  ${msg.line}:${msg.column} [${msg.severity === 2 ? 'ERROR' : 'WARN'}] ${msg.message} (${msg.ruleId})\n`;
      });
    }
  });
  fs.writeFileSync('lint-summary.txt', output);
} catch (e) {
  console.error('Error parsing report:', (e as Error).message);
}
