# MedSchedule AI

An academic prototype for multilingual medical appointment administration (English, French and Algerian Darja). It integrates Gemini, Google Calendar, a Gradio interface, FIFO waiting-list recovery and optional email reminders. It is not a medical diagnosis or treatment system.

## Architecture

Gradio → AI agent (Gemini tool selection) → Python validation and explicit confirmation → Google Calendar / local JSON waiting list. A separate Google Apps Script service reads opted-in calendar events and sends email reminders independently of Colab.

## Repository structure

- `MedSchedule_AI_Integrated.ipynb`: integrated backend, agent, interface and evaluation.
- `test_scenarios.json`: evaluation dataset.
- `evaluation/`: exported metrics, detailed results and resolved scenarios.
- `reminders/Code.gs` and `reminders/appsscript.json`: reminder service and configuration.
- `screenshots/`: sanitized evidence of tests and demonstrations.

## Quick start (Google Colab)

1. Open the notebook in Google Colab. Create a dedicated fictional-data Google Calendar and grant your Google service account permission to make changes to events. Enable Google Calendar API in its Google Cloud project. Obtain your own Gemini API key.
2. In Colab's Secrets panel (key icon), add the following values and enable notebook access. Never commit credentials.

| Secret | Value |
|---|---|
| `GOOGLE_SERVICE_ACCOUNT` | Full service-account JSON credential |
| `CALENDAR_ID` | Dedicated demonstration calendar ID |
| `GEMINI_API_KEY` | Your own Gemini API key |
| `DEMO_PASSWORD` | Password of at least 12 characters |
| `EVAL_CALENDAR_ID` | Separate empty writable evaluation calendar; required only for evaluation |

3. Execute setup and definition cells in order through Part C, including `connect_backend()`, the interface definition and the cell defining `launch_demo()`. The first code cell installs dependencies. Skip the scenario-upload cell unless evaluating. Do not run live write tests or evaluation commands for a normal demo. Optional model smoke tests can check connectivity.
4. Execute the following two lines in the existing launch cell, open the generated Gradio URL and sign in as `student` using `DEMO_PASSWORD`.

```python
close_demo()
launch_demo()
```

**Do not use Run all:** the submitted notebook may contain enabled evaluation, review, resume and export calls. The launch cell uses `debug=True` and may remain running; stop it when finished. The Gradio URL is temporary. The configured model is `gemini-3.1-flash-lite`; API availability and quota depend on the account.

## Demonstration

Use fictional patient names and phone numbers. Ask for available slots, request a booking and explicitly confirm with `yes`, `oui` or `نعم`. Try a conflicting booking, rescheduling, cancellation or waiting-list recovery. Clinic hours: Sunday–Thursday, 08:00–16:00, lunch 12:00–13:00, 20-minute slots, Africa/Algiers time zone.

## Email reminders

1. Create a Google Apps Script project, copy the supplied `Code.gs` and manifest configuration, and enable the advanced Google Calendar service. Set `CALENDAR_ID` to the same dedicated demonstration calendar. The script owner's Google account must have write access to that calendar and authorize Calendar and Mail permissions.
2. Create one time-driven trigger for `sendAppointmentReminders`, every 15 minutes. Keep `REMINDER_HOURS = 24`. Colab does not need to remain running for scheduled reminders.
3. In Gradio, open **Appointment reminders (optional)**, enter an email address you control and enable consent before requesting a booking. Confirm the appointment.
4. For an immediate demonstration, book a new appointment within the next 72 hours. Run `listDemoAppointments` in Apps Script, identify the intended appointment by its time and `already_sent: false`, and copy its `event_id`. Replace the ID in `testReminderNow` with that exact value, save, then execute `testReminderNow`. Verify the email in the recipient inbox. Run again and check that no duplicate arrives. Do not select another patient's appointment.

The demo bypasses the normal 24-hour window only for the selected event. It still checks consent and stored send status. A successful demo does not prove automatic delivery. Scheduled execution and manual delivery were observed; automatic email delivery within the normal window remains pending verification at the time of writing.

## Evaluation (optional)

Close the demo and stop its running cell if necessary. Upload `test_scenarios.json` to `/content/` using the notebook upload cell. Execute the evaluation definition cells in order, without executing their trailing review/export calls before `run_folder` exists. Use a separate empty evaluation calendar, never a real patient calendar.

```python
close_demo()
check_evaluation_setup()
run_folder = run_evaluation("RUN TEST CALENDAR")
review_responses(run_folder)
metrics = export_results(run_folder); failures = show_failures(run_folder)
```

If a run is incomplete, inspect the cause and resume only on the same local date and model using `run_evaluation("RUN TEST CALENDAR", resume_folder=run_folder)`. Do not run the resume cell automatically after a completed run. Download the generated results folder or ZIP after human review and export.

The dataset includes 30 required cases (12 actions, 6 conflicts, 6 medical requests, 6 FAQ) and three supplementary cases (2 recovery, 1 Darja). Consult the exported metrics for measured outcomes and denominators; the completion flag alone covers the required cases. Human review is required for relevant responses.

## Security and limitations

- Fictional clinic and patient data only; use consent for reminders and restrict access to the demonstration link.
- Keep credentials, passwords, personal data and unsanitized notebook outputs out of GitHub. Use your own credentials rather than sharing private keys.
- Waiting-list JSON and evaluation files under `/content/` are temporary; download them before the runtime ends.
- The assistant refuses medical advice and redirects urgent requests to emergency care. It is not a clinically validated system.
- External API availability, quotas and transient errors may affect execution. Reminder deduplication uses a stored appointment-time marker; email sending and calendar updates are not atomic, so exactly-once delivery is not guaranteed.
- The reminder script and exported evaluation files are separate from the notebook. This README was checked against notebook source and the described reminder workflow, not a fresh end-to-end deployment.
