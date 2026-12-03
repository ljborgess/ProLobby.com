// #345: opening a print in the panel is audited (RF-039).
import { Migration } from '@mikro-orm/migrations'

const BEFORE = `'role_changed', 'case_resolved', 'player_searched', 'two_factor_enrollment', 'recovery_code_used', 'plan_changed'`

export class Migration20261203120000 extends Migration {
  override async up(): Promise<void> {
    this.addSql(`alter table "audit_entry" drop constraint if exists "audit_entry_action_check";`)
    this.addSql(
      `alter table "audit_entry" add constraint "audit_entry_action_check" check ("action" in (${BEFORE}, 'print_viewed'));`,
    )
  }

  // audit_entry is append-only: rows already marked print_viewed stay, so the
  // narrower check only applies to new rows (`not valid`).
  override async down(): Promise<void> {
    this.addSql(`alter table "audit_entry" drop constraint if exists "audit_entry_action_check";`)
    this.addSql(
      `alter table "audit_entry" add constraint "audit_entry_action_check" check ("action" in (${BEFORE})) not valid;`,
    )
  }
}
