
const CALENDAR_ID = "4027a8792a70ba91da44974e589d96931fa3f0ae007fb4e89254631d9529ae69@group.calendar.google.com";
const TIMEZONE = "Africa/Algiers";
const REMINDER_HOURS = 24;

function sendAppointmentReminders(testMode = false, targetEventId = null) {
  if (testMode === true && !targetEventId) {
    throw new Error("A demo appointment ID is required.");
  }
  const lock = LockService.getScriptLock();

  if (!lock.tryLock(5000)) {
    return;
  }

  try {
    const now = new Date();
    const limit = new Date(
      now.getTime() + (testMode === true ? 72 : REMINDER_HOURS) * 60 * 60 * 1000
    );

    let pageToken;

    do {
      const response = Calendar.Events.list(CALENDAR_ID, {
        timeMin: now.toISOString(),
        timeMax: limit.toISOString(),
        singleEvents: true,
        showDeleted: false,
        privateExtendedProperty: "reminder_enabled=true",
        pageToken: pageToken
      });

      const events = response.items || [];

      for (const event of events) {
        try {
          if (event.status === "cancelled") continue;
          if (!event.start || !event.start.dateTime) continue;

          const properties = event.extendedProperties?.private || {};
          const email = properties.reminder_email;

          if (properties.reminder_enabled !== "true" || !email) {
            continue;
          }

          const start = new Date(event.start.dateTime);

          if (testMode === true && event.id !== targetEventId) {
  continue;
}

          if (start <= new Date() || start > limit) continue;

          const reminderKey = start.toISOString();

          // Avoid sending another reminder for the same appointment time.
          if (properties.reminder_sent_for === reminderKey) {
            continue;
          }

          if (MailApp.getRemainingDailyQuota() < 1) {
            console.warn("Daily email quota reached.");
            return;
          }

          const date = Utilities.formatDate(
            start, TIMEZONE, "dd/MM/yyyy"
          );

          const time = Utilities.formatDate(
            start, TIMEZONE, "HH:mm"
          );

          const subject = "MedSchedule AI - Appointment Reminder";

          const body =
            "Hello,\n\n" +
            "This is a reminder of your upcoming appointment.\n\n" +
            "Date: " + date + "\n" +
            "Time: " + time + "\n\n" +
            "Please arrive on time.\n\n" +
            "MedSchedule AI";

          MailApp.sendEmail({
            to: email,
            subject: subject,
            body: body,
            name: "MedSchedule AI"
          });

          properties.reminder_sent_for = reminderKey;

          Calendar.Events.patch(
            {
              extendedProperties: {
                private: properties
              }
            },
            CALENDAR_ID,
            event.id
          );

          console.log("Appointment reminder sent.");

        } catch (error) {
          console.error("Reminder processing failed.");
        }
      }

      pageToken = response.nextPageToken;

    } while (pageToken);

  } finally {
    lock.releaseLock();
  }
}

function checkReminderBooking() {
  const response = Calendar.Events.list(CALENDAR_ID, {
    timeMin: "2026-12-13T11:00:00+01:00",
    timeMax: "2026-12-13T11:20:00+01:00",
    singleEvents: true,
    showDeleted: false
  });

  for (const event of response.items || []) {
    const p = event.extendedProperties?.private || {};

    console.log(JSON.stringify({
      start: event.start.dateTime,
      reminder_enabled: p.reminder_enabled,
      email_exists: Boolean(p.reminder_email),
      already_sent: p.reminder_sent_for ===
        new Date(event.start.dateTime).toISOString()
    }));
  }
}

function testReminderNow() {
  const eventId = "hr5oh4gg2p25nm0v0oidfcul8g";
  sendAppointmentReminders(true, eventId);
}



function listDemoAppointments() {
  const now = new Date();
  const limit = new Date(
    now.getTime() + 72 * 60 * 60 * 1000
  );

  let pageToken;

  do {
    const response = Calendar.Events.list(CALENDAR_ID, {
      timeMin: now.toISOString(),
      timeMax: limit.toISOString(),
      singleEvents: true,
      showDeleted: false,
      privateExtendedProperty: "reminder_enabled=true",
      pageToken: pageToken
    });

    for (const event of response.items || []) {
      if (!event.start?.dateTime) continue;

      const p = event.extendedProperties?.private || {};
      const start = new Date(event.start.dateTime);

      if (!p.reminder_email || start <= now) continue;

      console.log(JSON.stringify({
        event_id: event.id,
        appointment: Utilities.formatDate(
          start, TIMEZONE, "dd/MM/yyyy HH:mm"
        ),
        already_sent: p.reminder_sent_for ===
          start.toISOString()
      }));
    }

    pageToken = response.nextPageToken;
  } while (pageToken);
}