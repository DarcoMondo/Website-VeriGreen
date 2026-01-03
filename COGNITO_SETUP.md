# AWS Cognito Setup Instructions

## Problema: Client Secret Configuration

L'errore "Client is configured with secret but SECRET_HASH was not received" indica che il tuo Cognito App Client è configurato con un **client secret**, ma l'SDK JavaScript (`amazon-cognito-identity-js`) **non supporta** client con client secret per applicazioni frontend.

## Soluzione Consigliata: Creare un Nuovo App Client Senza Client Secret

Per applicazioni frontend (SPA), AWS Cognito raccomanda di **NON usare un client secret** perché non può essere nascosto nel codice client.

### Passi per Creare un Nuovo App Client:

1. **Accedi alla Console AWS Cognito**
   - Vai su https://console.aws.amazon.com/cognito/
   - Seleziona la regione: **eu-west-1**
   - Trova il tuo User Pool: **eu-west-1_bc6TsE1QK**

2. **Crea un Nuovo App Client**
   - Vai alla sezione **"App integration"**
   - Nella sezione **"App clients and analytics"**, clicca su **"Add an app client"**
   - Assegna un nome (es: "greenwash-scanner-spa")
   - **IMPORTANTE**: **Deseleziona** l'opzione **"Generate client secret"**
   - Configura le altre impostazioni:
     - **Authentication flows**: Seleziona "ALLOW_USER_PASSWORD_AUTH" e "ALLOW_REFRESH_TOKEN_AUTH"
     - **OAuth 2.0 grant types**: Se necessario, seleziona "Authorization code grant"
   - Clicca su **"Create app client"**

3. **Aggiorna il Client ID nel Codice**
   - Copia il nuovo **Client ID** generato
   - Aggiorna il file `frontend/src/config/cognito.js` con il nuovo Client ID:
     ```javascript
     const poolData = {
       UserPoolId: 'eu-west-1_bc6TsE1QK',
       ClientId: 'NUOVO_CLIENT_ID_QUI'  // Sostituisci con il nuovo Client ID
     }
     ```

4. **Configura Callback URLs (se necessario)**
   - Nella sezione **"Hosted UI"** del nuovo App Client
   - Aggiungi i callback URLs:
     - Allowed callback URLs: `http://localhost:5173`
     - Allowed sign-out URLs: `http://localhost:5173`

## Nota Importante

⚠️ **Non puoi modificare un App Client esistente per rimuovere il client secret**. Devi creare un nuovo App Client senza client secret.

## Alternativa (Non Raccomandata)

Se per qualche motivo devi mantenere il client con secret, dovrai:
1. Usare l'API REST di Cognito direttamente invece dell'SDK JavaScript
2. Calcolare manualmente il SECRET_HASH per ogni richiesta
3. Gestire l'autenticazione tramite chiamate API dirette

Questa soluzione è **molto più complessa** e **meno sicura** per un'applicazione frontend.

