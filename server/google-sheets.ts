// Google Sheets integration using Replit connector
import { google } from 'googleapis';

let connectionSettings: any;

async function getAccessToken() {
  if (connectionSettings && connectionSettings.settings.expires_at && new Date(connectionSettings.settings.expires_at).getTime() > Date.now()) {
    return connectionSettings.settings.access_token;
  }
  
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=google-sheet',
    {
      headers: {
        'Accept': 'application/json',
        'X_REPLIT_TOKEN': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  const accessToken = connectionSettings?.settings?.access_token || connectionSettings.settings?.oauth?.credentials?.access_token;

  if (!connectionSettings || !accessToken) {
    throw new Error('Google Sheet not connected');
  }
  return accessToken;
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
async function getGoogleSheetClient() {
  const accessToken = await getAccessToken();

  const oauth2Client = new google.auth.OAuth2();
  oauth2Client.setCredentials({
    access_token: accessToken
  });

  return google.sheets({ version: 'v4', auth: oauth2Client });
}

const SPREADSHEET_ID = '1lTxzXXrWxfdFFakrNDprDtxt0gJsL7YHwJTtvvoZOsk';

export interface DecisionRow {
  id: string;
  meetingId: string;
  meetingTitle: string;
  decision: string;
  createdAt: string;
}

export interface TaskRow {
  id: string;
  meetingId: string;
  meetingTitle: string;
  task: string;
  ownerAgent: string;
  status: string;
  createdAt: string;
}

export async function appendDecisionToSheet(decision: DecisionRow): Promise<void> {
  try {
    const sheets = await getGoogleSheetClient();
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Decisions!A:E',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          decision.id,
          decision.meetingId,
          decision.meetingTitle,
          decision.decision,
          decision.createdAt,
        ]],
      },
    });
    
    console.log('Decision appended to Google Sheets:', decision.id);
  } catch (error) {
    console.error('Failed to append decision to Google Sheets:', error);
    throw error;
  }
}

export async function appendTaskToSheet(task: TaskRow): Promise<void> {
  try {
    const sheets = await getGoogleSheetClient();
    
    await sheets.spreadsheets.values.append({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Tasks!A:G',
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[
          task.id,
          task.meetingId,
          task.meetingTitle,
          task.task,
          task.ownerAgent,
          task.status,
          task.createdAt,
        ]],
      },
    });
    
    console.log('Task appended to Google Sheets:', task.id);
  } catch (error) {
    console.error('Failed to append task to Google Sheets:', error);
    throw error;
  }
}

export async function updateTaskStatusInSheet(taskId: string, newStatus: string): Promise<void> {
  try {
    const sheets = await getGoogleSheetClient();
    
    // First, find the row with this task ID
    const response = await sheets.spreadsheets.values.get({
      spreadsheetId: SPREADSHEET_ID,
      range: 'Tasks!A:G',
    });
    
    const rows = response.data.values || [];
    let rowIndex = -1;
    
    for (let i = 0; i < rows.length; i++) {
      if (rows[i][0] === taskId) {
        rowIndex = i + 1; // Sheets rows are 1-indexed
        break;
      }
    }
    
    if (rowIndex === -1) {
      console.log('Task not found in Google Sheets:', taskId);
      return;
    }
    
    // Update the status column (F)
    await sheets.spreadsheets.values.update({
      spreadsheetId: SPREADSHEET_ID,
      range: `Tasks!F${rowIndex}`,
      valueInputOption: 'USER_ENTERED',
      requestBody: {
        values: [[newStatus]],
      },
    });
    
    console.log('Task status updated in Google Sheets:', taskId, newStatus);
  } catch (error) {
    console.error('Failed to update task status in Google Sheets:', error);
    throw error;
  }
}

export async function isGoogleSheetsConfigured(): Promise<boolean> {
  try {
    await getAccessToken();
    return true;
  } catch {
    return false;
  }
}
