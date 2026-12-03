---
title: Limiance Gateway
language_tabs:
  - shell: Shell
  - http: HTTP
  - javascript: JavaScript
  - ruby: Ruby
  - python: Python
  - php: PHP
  - java: Java
  - go: Go
toc_footers: []
includes: []
search: true
code_clipboard: true
highlight_theme: darkula
headingLevel: 2
generator: "@tarslib/widdershins v4.0.30"

---

# Limiance Gateway

All REST/HTTP endpoints for Limiance Backend Gateway.

Base URLs:

# Authentication

- HTTP Authentication, scheme: bearer

- HTTP Authentication, scheme: bearer

- HTTP Authentication, scheme: bearer

# KYC

## GET Get KYC status

GET /api/v1/users/kyc_status

Returns the current KYC verification status, tier, and a human-readable tier name/description for the authenticated user.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 0,
  "success": true,
  "message": "string",
  "error": "string",
  "kycStatus": "APPROVED",
  "rejectionReason": "string",
  "submittedAt": "string",
  "tier": 0,
  "tierName": "Tier 1 — Basic",
  "tierDescription": "Identity verified (face match + government ID)."
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» error|string|false|none||none|
|» kycStatus|string|false|none||none|
|» rejectionReason|string|false|none||none|
|» submittedAt|string|false|none||none|
|» tier|integer|false|none||none|
|» tierName|string|false|none||none|
|» tierDescription|string|false|none||none|

#### Enum

|Name|Value|
|---|---|
|tier|0|
|tier|1|
|tier|2|

## POST Start KYC

POST /api/v1/users/kyc_start

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Auth

## POST Register

POST /api/v1/users/register

> Body Parameters

```json
{
    "email": "ayoseunsolomon@gmail.com",
    "phone": "09078097974",
    "password": "Lim!@nce2024xchnge",
    "confirmPassword": "Lim!@nce2024xchnge",
    "firstName": "Limnce",
    "lastName": "Limnce",
    "country": "Nigeria"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» firstName|body|string| yes |none|
|» lastName|body|string| yes |none|
|» email|body|string| yes |none|
|» password|body|string| yes |none|
|» referralCode|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Login

POST /api/v1/users/login

> Body Parameters

```json
{
    "emailOrPhone": "ayoseunsolomon@gmail.com",
    "password": "Lim!@nce2024xchnge",
    "rememberMe": false,
    "userAgent": "Mozilla/5.0 ...",
    "lotNumber": "b413bb1b85b646f9889b04a84ddbce68",
    "captchaOutput": "ymQJ7n7OdCWVEBuMCBZ7FqnQNMru6O1VCJ3pjw4Izl1n1ng2s1weAQ6kOjabH6nnrKPTsXKwruYUFMYnFrJ5z592-dCbqywTvhB42XRi2e8QlmCsiao_MijANQ2lotjKgUWVO3PPdNOGRw04ENEhIRbvirT8ydmwtvJhYUb9ap4OnZs3-SrQwTOWwkxplFnz_7EJP9uBW-lufwRo8hJLJchS8PSkVdebFtb0eY25zDp4xGpZDZ_RxkFhRjlzfea2t_MX4KR7Ad3zDIsUOZG6y2ONA7C0n4AE6Smf45_FOvIxK_Ycac34RKuQUwDGWjXLpttPLfqYdix_-ZmUOLGeWxe13g1CmtyaZkXZC6aUTKHB_Dw6YwVmjZjbpZ3sDwGGvm7GAqBk96DL9Q9mth4VbEbEGirwgis3sf9YdGjwfRYfAnGyO6xA6GAZN5H9XTtB",
    "passToken": "1d4e173686daa8271cb06d123852cea19e1a7b4f782b764e55cd2b27ad45525f",
    "genTime": "1790032855"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» emailOrPhone|body|string| yes |none|
|» password|body|string| yes |none|
|» rememberMe|body|boolean| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Social login

POST /users/login_socials

Authenticate user via social account (Google, Apple, etc.)

> Body Parameters

```json
{
  "id": "string",
  "rememberMe": true,
  "token": "string",
  "userAgent": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.SocialLoginRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.socialloginrequest)| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## POST Forgot password

POST /api/v1/users/forgot_password

> Body Parameters

```json
{
    "email": "ayoseunsolomon@gmail.com"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» email|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Refresh token

POST /api/v1/users/refresh_token

> Body Parameters

```json
{
    "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ1c2VySUQiOiIzZGZjYWY0OSIsImVtYWlsIjoiYWRlZ29rZWFkZW5pcmFuOTY2QGdtYWlsLmNvbSIsImV4cCI6MTc3OTkyNzgzNywiaWF0IjoxNzc5ODg0NjM3fQ.W6QuVZqR69LhR6irM574FpMM-R8DZ8-DKSAlm3EZCcA"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» refreshToken|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Verify email

POST /api/v1/users/verify_email

> Body Parameters

```json
{
    "email": "ayoseunsolomon@gmail.com",
    "otp": "876380"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» otp|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Reset password

POST /api/v1/users/reset_password

> Body Parameters

```json
{
    "code": "343967",
    "email": "ayoseunsolomon@gmail.com",
    "confirmPassword": "new_Password1234!",
    "newPassword": "new_Password1234!"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» otp|body|string| yes |none|
|» newPassword|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Update user profile

POST /api/v1/users/update_user

> Body Parameters

```json
{
    "firstName": "Jane",
    "lastName": "Doe",
    "phone": "+2348000000000",
    "username": "ay"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» firstName|body|string| yes |none|
|» lastName|body|string| yes |none|
|» phone|body|string| yes |none|
|» username|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Change password

POST /api/v1/users/change_password

> Body Parameters

```json
{
    "oldPassword": "SecurePass123!",
    "newPassword": "NewSecurePass456!"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» oldPassword|body|string| yes |none|
|» newPassword|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Complete second-factor login

POST /api/v1/users/login/verify_second_factor

Completes a login that was parked pending a second factor. When BOTH email OTP and TOTP are enabled for the account, they must be cleared sequentially in two separate calls, not one combined request: (1) call this endpoint with `loginChallengeToken` + `emailOtpCode` only — the response comes back with `requiresSecondFactor: true` and `totpRequired: true` (same `loginChallengeToken`), meaning the OTP step is done and only TOTP remains; (2) call this endpoint again with the same `loginChallengeToken` + `totpCode` to complete the login and receive tokens. If only one factor is enabled for the account, a single call with that factor's code completes the login directly. All failure responses return a generic "Invalid or expired login session" error so a caller cannot distinguish which factor was wrong.

> Body Parameters

```json
{
    "loginChallengeToken": "9a1f9557-cc0a-464b-b229-e5bdd636887d",
    "emailOtpCode": "434959",
    "totpCode": "516913",
    "rememberMe": true
}
```

```json
{
    "loginChallengeToken": "b3f1...-uuid",
    "totpCode": "123456",
    "rememberMe": false
}
```

```json
{
    "loginChallengeToken": "b3f1...-uuid",
    "totpCode": "123456",
    "rememberMe": false
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|body|body|object| yes |none|
|» loginChallengeToken|body|string| yes |Token returned by POST /users/login when a second factor is required|
|» totpCode|body|string| no |6-digit authenticator app code. Only accepted once the email OTP step (if required) has already been cleared.|
|» emailOtpCode|body|string| no |6-digit code emailed to the user. Required first if the account has email OTP enabled.|
|» rememberMe|body|boolean| no |none|

> Response Examples

> Login complete, or intermediate step\-up response if another factor is still pending

```json
{
    "statusCode": 200,
    "success": false,
    "message": "second factor required",
    "requiresSecondFactor": true,
    "totpRequired": true,
    "emailOtpRequired": false,
    "loginChallengeToken": "b3f1...-uuid"
}
```

```json
{
    "statusCode": 200,
    "success": true,
    "message": "Login successful",
    "accessToken": "...",
    "refreshToken": "..."
}
```

> 400 Response

```json
{
  "statusCode": 0,
  "success": true,
  "error": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|Login complete, or intermediate step-up response if another factor is still pending|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Invalid/expired challenge token, or wrong code|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|none|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» error|string|false|none||none|
|» accessToken|string|false|none||none|
|» refreshToken|string|false|none||none|
|» data|object|false|none||none|
|» requiresSecondFactor|boolean|false|none||true when another factor is still needed (see totpRequired/emailOtpRequired)|
|» totpRequired|boolean|false|none||none|
|» emailOtpRequired|boolean|false|none||none|
|» loginChallengeToken|string|false|none||Reuse this same token for the next step|

HTTP Status Code **400**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» error|string|false|none||none|

HTTP Status Code **500**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|string|false|none||none|
|» error|string|false|none||none|

## GET Logout

GET /api/v1/auth/logout

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Logout (POST)

POST /api/v1/users/logout

Revokes the caller's access/refresh tokens and clears HttpOnly session cookies.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Auth/2FA

## POST Enable 2FA

POST /api/v1/users/enable_2fa

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Disable two-factor authentication

POST /users/disable_2fa

Disables 2FA after verifying the current TOTP code

> Body Parameters

```json
{
  "code": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[Body](#schemabody)| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## POST Verify 2FA

POST /api/v1/users/verify_2fa

> Body Parameters

```json
{
    "code": "222405"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» code|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Wallet

## GET Get wallet by ID

GET /api/v1/wallet/76d56437-d346-4609-99a5-67db1924ea73

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get all wallets

GET /api/v1/wallet/all_wallets

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Suspend wallet

POST /wallet/wallets/<wallet-id>/suspend

> Body Parameters

```json
{
    "reason": "Suspicious activity"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» reason|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Delete a wallet

DELETE /api/v1/wallet/wallets/{walletId}

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|walletId|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET Get the authenticated user's fiat transaction history

GET /api/v1/trading/fiat/history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# Wallet/Withdrawal

## POST Initiate withdrawal

POST /api/v1/wallet/initiate_withdrawal

> Body Parameters

```json
{
  "walletId": "6b67827e-554c-460a-854a-fec6d85d9be1", //wallet address of that chain
  "asset": "SOL", //coin or token
  "chain": "SOLANA", //chain or network name
  "amount": "0.01", //amount
  "destinationAddress": "7DbPvPYKaRAx5daqYsUVGPusTnYeojr9xNw7iQQ4rB6r", //receipent
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» walletId|body|string| yes |none|
|» asset|body|string| yes |none|
|» network|body|string| yes |none|
|» amount|body|string| yes |none|
|» destinationAddress|body|string| yes |none|
|» idempotencyKey|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Withdrawal

POST /api/v1/wallet/confirm_withdrawal

> Body Parameters

```json
{
    "otpCode": "466006"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|X-2FA-Code|header|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» walletId|body|string| yes |none|
|» asset|body|string| yes |none|
|» network|body|string| yes |none|
|» amount|body|string| yes |none|
|» destinationAddress|body|string| yes |none|
|» idempotencyKey|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get network withdrawal/transfer fees

GET /api/v1/wallet/fees

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET Get the minimum withdrawal amount per asset

GET /api/v1/wallet/minimum_withdrawal

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|query|query|string| no |none|
|is_tradable|query|boolean| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# Wallet/Transactions

## GET Get User Transaction History

GET /api/v1/wallet/user/transactions_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|transaction_type|query|string| no |none|
|status|query|string| no |none|
|start_date|query|string| no |none|
|end_date|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Wallet Transaction History

GET /api/v1/wallet/6b67827e-554c-460a-854a-fec6d85d9be1/transaction_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|transaction_type|query|string| no |none|
|status|query|string| no |none|
|start_date|query|string| no |none|
|end_date|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get single wallet transaction history

GET /api/v1/wallet/{wallet_id}/transactions_history

Retrieves paginated transaction history for a specific wallet ID.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|wallet_id|path|string| yes |Wallet ID|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|start_date|query|string| no |Start date|
|end_date|query|string| no |End date|
|type|query|string| no |Transaction type filter|
|status|query|string| no |Status filter|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Wallet/Balance

## GET Get Balance

GET /api/v1/wallet/balance

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|account|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get balance allocations

GET /api/v1/wallet/balance_allocations

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get user portfolio

GET /api/v1/wallet/portfolio

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|query|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get spot wallet balance

GET /api/v1/wallet/balance/spot

Returns total Spot account valuation in USD, NGN, and BTC.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get margin wallet balance

GET /api/v1/wallet/balance/margin

Returns total Margin account valuation in USD, NGN, and BTC.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get futures wallet balance

GET /api/v1/wallet/balance/futures

Returns total Futures account valuation in USD, NGN, and BTC.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get total portfolio balance

GET /api/v1/wallet/balance/total

Returns combined portfolio valuation across Spot, Margin, Futures, and Funding accounts in USD, NGN, and BTC.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Wallet/Transfer

## POST Internal transfer (intra-wallet)

POST /api/v1/wallet/internal_transfer

> Body Parameters

```json
{
    "symbol": "USDT",
    "fromBalance": "funding_balance",
    "toBalance": "margin_balance",
    "amount": 2000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» fromBalance|body|string| yes |none|
|» toBalance|body|string| yes |none|
|» amount|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get external transfer code

GET /api/v1/wallet/get_external_transfer_code/ETH

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST External transfer (inter-wallet)

POST /api/v1/wallet/external_transfer

> Body Parameters

```json
{
    "symbol": "btc",
    "amount": "0.05",
    "sourceWallet": "funding_balance",
    "destinationWallet": "funding_balance",
    "recipientAccount": "083d5a2b",
    "releaseCode": "473496"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» toUserId|body|string| yes |none|
|» symbol|body|string| yes |none|
|» fromBalance|body|string| yes |none|
|» toBalance|body|string| yes |none|
|» amount|body|string| yes |none|
|» releaseCode|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Wallet/Whitelist

## POST Add Whitelisted Wallet

POST /api/v1/wallet/whitelist

> Body Parameters

```json
{
    "chain": "solana",
    "address": "",
    "alias": "niyi-sol"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Delete Whitelisted Wallet

DELETE /api/v1/wallet/whitelist

> Body Parameters

```json
{
    "chain": "",
    "address": ""
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Whitelisted Wallets

GET /api/v1/wallet/whitelist

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|chain|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Suspend one of the authenticated user's own wallets

POST /api/v1/wallet/wallets/{walletId}/suspend

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|walletId|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## PUT Update whitelisted address alias (PUT)

PUT /api/v1/wallet/whitelist/alias

Updates the human-readable label/alias for a whitelisted withdrawal address.

> Body Parameters

```json
{
    "id": "wl-12345",
    "alias": "My Ledger Cold Wallet"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» id|body|string| yes |Whitelist entry ID|
|» alias|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## PATCH Update whitelisted address alias (PATCH)

PATCH /api/v1/wallet/whitelist/alias

Updates the human-readable label/alias for a whitelisted withdrawal address.

> Body Parameters

```json
{
    "id": "wl-12345",
    "alias": "My Ledger Cold Wallet"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» id|body|string| yes |Whitelist entry ID|
|» alias|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Wallet/Deposit

## GET Get the minimum deposit amount per asset

GET /api/v1/wallet/minimum_deposit

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|asset|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Generate Wallet

POST /api/v1/wallet/generate

> Body Parameters

```json
{
    "chain": "base"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{
    "error": "Authorization token not provided",
    "message": "",
    "statusCode": 400
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get deposit vault address

GET /api/v1/wallet/deposit/address

Returns the user's on-chain deposit address for the specified chain/network (deploys vault on first request if needed).

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|chain|query|string| no |Blockchain network (e.g. ETH, BSC, TRON, SOL)|
|symbol|query|string| no |Token symbol (e.g. USDT, ETH, SOL)|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Wallet/Fiat

## POST Get a fiat conversion quote

POST /api/v1/wallet/fiat/quote

> Body Parameters

```json
{
    "depositAmount": "500",
    "symbol": "btc",
    "currency": "ngn"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Create a one-time NGN deposit account

POST /api/v1/wallet/fiat/deposit/account

Provisions a Monnify virtual account for a bank-transfer deposit, to be credited as symbol once settled. Requires deposits enabled on the account.

> Body Parameters

```json
{
    "symbol": "SOL",
    "bankCode": "required",
    "amount": "5000"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[TemporaryDepositAccountRequest](#schematemporarydepositaccountrequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "success": true,
  "error": "string",
  "accountNumber": "string",
  "accountName": "string",
  "bankName": "string",
  "bankCode": "string",
  "accountDurationSeconds": 0,
  "ussdPayment": "string",
  "requestTime": "string",
  "expiresOn": "string",
  "transactionReference": "string",
  "paymentReference": "string",
  "amount": "string",
  "fee": "string",
  "totalPayable": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[TemporaryDepositAccountResponse](#schematemporarydepositaccountresponse)|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|[TemporaryDepositAccountResponse](#schematemporarydepositaccountresponse)|

## POST Confirm a fiat deposit settled

POST /api/v1/wallet/fiat/deposit/{transaction_reference}/confirm

Verifies the bank transfer for transaction_reference actually settled with Monnify and credits the user. Requires deposits enabled on the account.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|transaction_reference|path|string| yes |Transaction reference from POST /wallet/fiat/deposit/account|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 0,
  "success": true,
  "message": "string",
  "error": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[DefaultResponse](#schemadefaultresponse)|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|[DefaultResponse](#schemadefaultresponse)|

## GET List supported banks

GET /api/v1/wallet/fiat/banks

Banks Monnify supports as virtual-account/withdrawal destinations

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "banks": [
    {
      "baseUssdCode": "string",
      "code": "string",
      "name": "string",
      "ussdTemplate": "string"
    }
  ],
  "error": "string",
  "success": true
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BanksListResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bankslistresponse)|

## POST Pay by card

POST /api/v1/wallet/fiat/card/pay

Charges a card directly, to be credited as symbol once settled. May require a CompleteCardOTP/CompleteCard3DS follow-up — see response.

> Body Parameters

```json
{
  "amount": "string",
  "cardCvv": "string",
  "cardExpiryMonth": "string",
  "cardExpiryYear": "string",
  "cardNumber": "string",
  "cardPin": "string",
  "symbol": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardrequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "amountPaid": "string",
  "currencyPaid": "string",
  "error": "string",
  "paymentReference": "string",
  "paymentStatus": "string",
  "responseMessage": "string",
  "success": true,
  "transactionReference": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardresponse)|

## POST Complete a card payment with OTP

POST /api/v1/wallet/fiat/card/otp

> Body Parameters

```json
{
  "otp": "string",
  "tokenId": "string",
  "transactionReference": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCardOTPRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecardotprequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "authorizedAmount": "string",
  "error": "string",
  "message": "string",
  "paymentReference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CardAuthResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cardauthresponse)|

## POST Complete a card payment with 3-D Secure

POST /api/v1/wallet/fiat/card/3ds

> Body Parameters

```json
{
  "apiKey": "string",
  "cardCvv": 0,
  "cardExpiryMonth": 0,
  "cardExpiryYear": 0,
  "cardNumber": "string",
  "cardPin": 0,
  "transactionReference": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCard3DSRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecard3dsrequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "authorizedAmount": "string",
  "error": "string",
  "message": "string",
  "paymentReference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CardAuthResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cardauthresponse)|

## POST Withdraw to a bank account

POST /api/v1/wallet/fiat/withdraw

Deducts amount of symbol from the caller's balance and starts a bank payout. May require CompleteFiatWithdrawal if 2FA disbursement is enabled — see response Status.

> Body Parameters

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "amount": "string",
  "bankCode": "string",
  "symbol": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateFiatWithdrawalRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatefiatwithdrawalrequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "amount": "string",
  "currency": "string",
  "dateCreated": "string",
  "destinationAccountName": "string",
  "destinationAccountNumber": "string",
  "destinationBankCode": "string",
  "destinationBankName": "string",
  "error": "string",
  "narration": "string",
  "reference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.FiatWithdrawalResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.fiatwithdrawalresponse)|

## POST Authorize a pending bank withdrawal

POST /api/v1/wallet/fiat/withdraw/authorize

Submits the authorization code Monnify sent to complete a withdrawal left in PENDING_AUTHORIZATION

> Body Parameters

```json
{
  "authorizationCode": "string",
  "reference": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteFiatWithdrawalRequest](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completefiatwithdrawalrequest)| yes |none|

> Response Examples

> 200 Response

```json
{
  "amount": "string",
  "currency": "string",
  "dateCreated": "string",
  "destinationAccountName": "string",
  "destinationAccountNumber": "string",
  "destinationBankCode": "string",
  "destinationBankName": "string",
  "error": "string",
  "narration": "string",
  "reference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.FiatWithdrawalResponse](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.fiatwithdrawalresponse)|

## GET Get fiat transaction history

GET /api/v1/wallet/fiat/history

Retrieves paginated fiat deposits, card payments, and bank withdrawals

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|start_date|query|string| no |none|
|end_date|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|Get fiat transaction history|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

# Wallet/Fiat/cNGN

## GET List supported cNGN banks

GET /api/v1/wallet/fiat/cngn/banks

Returns Nigerian commercial banks supported by cNGN rails for redemptions/withdrawals.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET List supported cNGN blockchain networks

GET /api/v1/wallet/fiat/cngn/networks

Returns blockchain networks supported for cNGN on-chain mint/redemption.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get cNGN float balance

GET /api/v1/wallet/fiat/cngn/balance

Returns current cNGN balance across supported chains.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST Verify recipient bank account (cNGN)

POST /api/v1/wallet/fiat/cngn/account/verify

Resolves and verifies a Nigerian bank account number and bank code prior to cNGN withdrawal.

> Body Parameters

```json
{
    "bank_code": "058",
    "account_number": "0123456789"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» bank_code|body|string| yes |none|
|» account_number|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST Create temporary cNGN deposit virtual account

POST /api/v1/wallet/fiat/cngn/deposit/account

Generates a virtual bank account for NGN deposit via cNGN liquidity rails.

> Body Parameters

```json
{
    "amount": 50000,
    "symbol": "CNGN"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» amount|body|number| yes |none|
|» symbol|body|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST Initiate cNGN fiat bank withdrawal

POST /api/v1/wallet/fiat/cngn/withdraw

Redeems user balance and initiates a bank payout via cNGN rails (requires KYC Tier 1+ and 2FA if enabled).

> Body Parameters

```json
{
    "amount": 25000,
    "symbol": "CNGN",
    "bank_code": "058",
    "account_number": "0123456789",
    "account_name": "JOHN DOE"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» amount|body|number| yes |none|
|» symbol|body|string| no |none|
|» bank_code|body|string| yes |none|
|» account_number|body|string| yes |none|
|» account_name|body|string| yes |none|
|» narration|body|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Wallet/Conversion

## POST Convert asset

POST /api/v1/wallet/convert_asset

> Body Parameters

```json
{
    "fromSymbol": "BTC",
    "toSymbol": "USDT",
    "amount": "0.05"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» fromAsset|body|string| yes |none|
|» toAsset|body|string| yes |none|
|» amount|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Get Token Conversion Rate

POST /api/v1/trading/conversion_rate

> Body Parameters

```json
{
    "fromAsset": "BTC",
    "toAsset": "USDT",
    "quantity": "1"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» fromAsset|body|string| yes |none|
|» toAsset|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Get token conversion rate (Wallet Service)

POST /api/v1/wallet/conversion_rate

Quotes real-time conversion rate between two assets via Wallet Service using unified freshness invariants.

> Body Parameters

```json
{
    "fromAsset": "BTC",
    "toAsset": "USDT",
    "quantity": "1"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» fromAsset|body|string| yes |none|
|» toAsset|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get token conversion history

GET /api/v1/trading/convert/history

Retrieves paginated history of instant asset conversions for the authenticated user.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|start_date|query|string| no |Start date filter (YYYY-MM-DD)|
|end_date|query|string| no |End date filter (YYYY-MM-DD)|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# P2P/Payment Methods

## GET Get payment methods

GET /api/v1/trading/p2p/payment_methods

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get specific payment method

GET /trading/p2p/get_payment_by_method_by_id/<payment-method-id>

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Save bank payment method

POST /api/v1/trading/p2p/payment_methods/bank

> Body Parameters

```json
{
    "bankName": "First Bank",
    "accountNumber": "0123456789",
    "accountName": "John Doe"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» bankName|body|string| yes |none|
|» accountNumber|body|string| yes |none|
|» accountName|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Delete payment method

DELETE /trading/p2p/payment_methods/<payment-method-id>

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Advertiser

## GET Become advertiser

GET /api/v1/trading/p2p/become_an_advertiser

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get advertiser info

GET /api/v1/trading/p2p/advertiser_info

Get a P2P advertiser's public profile (name, rating, completed orders, verified/active status). Pass advertiser_id to view another user's profile — e.g. before trading with them; omit it to view your own.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|advertiser_id|query|string| no |Advertiser's user ID — defaults to the authenticated user if omitted|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET Get Advertiser Reviews

GET /api/v1/trading/p2p/advertiser/0e7bc6a8/reviews

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Orders

## GET Get all P2P orders

GET /api/v1/trading/p2p/all_orders

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|type|query|string| yes |BUY | SELL|
|asset|query|string| yes |none|
|currency|query|string| no |none|
|payment_method|query|string| no |none|
|status|query|string| no |none|
|country|query|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Sell- Create P2P order

POST /api/v1/trading/p2p/create_order

> Body Parameters

```json
{
    "type": "SELL",
    "asset": "BTC",
    "fiat": "NGN",
    "fixedPrice": 95000000,
    "floatingPrice": false,
    "assetLogo": "https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png?1704266489",
    "quantity": 0.01,
    "minQuantity": 0.001,
    "maxQuantity": 0.01,
    "paymentDuration": "15",
    "paymentMethod": [
        "00c491a-8938-48e3-9690-827deb688a38"
    ],
    "remark": "Fast trade, verified only",
    "selectedCountry": "NG"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» type|body|string| yes |none|
|» asset|body|string| yes |none|
|» fiat|body|string| yes |none|
|» fixedPrice|body|integer| yes |none|
|» floatingPrice|body|boolean| yes |none|
|» assetLogo|body|string| yes |none|
|» quantity|body|number| yes |none|
|» minQuantity|body|number| yes |none|
|» maxQuantity|body|number| yes |none|
|» paymentDuration|body|string| yes |none|
|» paymentMethod|body|[string]| yes |none|
|» remark|body|string| yes |none|
|» selectedCountry|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get P2P order by ID

GET /trading/p2p/get_order_by_id/<order-id>

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Deactivate all P2P advertisements

GET /trading/p2p/deactivate_orders

Pauses all active advertisement orders for the authenticated merchant

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|Deactivate all P2P advertisements|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## GET Reactivate all P2P advertisements

GET /trading/p2p/reactivate_orders

Restores all paused advertisement orders for the authenticated merchant

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|Reactivate all P2P advertisements|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## GET Deactivate single order

GET /api/v1/trading/p2p/deactivate_single_order/d7d8b5ff-f4f3-4728-b383-8b6ff417876f

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Reactivate single order

GET /api/v1/trading/p2p/reactivate_single_order/ed124046-1f22-4454-9a71-ca4d2ac760ea

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Order Matching

## GET View all advertiser reviews 

GET /api/v1/trading/p2p/advertiser_reviews

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{"statusCode":500,"success":false,"message":"Failed to fetch advertiser reviews","reviews":[],"totalPages":0,"currentPage":0,"totalRecords":0,"positiveCount":0,"negativeCount":0,"averageRating":0,"error":"internal error"}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Release order match

POST /api/v1/trading/p2p/release_order/5954e73c-756e-48fb-b37d-396274e56b99

> Body Parameters

```json
{
    "releaseCode": "123456"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|X-2FA-Code|header|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» releaseCode|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get all matched orders

GET /api/v1/trading/p2p/all_matched_orders

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get matched order by ID

GET /trading/p2p/matched_order/<order-match-id>

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Add review

POST /api/v1/trading/p2p/add_review

> Body Parameters

```json
{
    "orderMatchId": "ff0bce52-de58-4b4f-8fc1-ce58357ad2f2",
    "rating": 5,
    "review": "Fast and trustworthy trader!"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» orderMatchId|body|string| yes |none|
|» rating|body|integer| yes |none|
|» review|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Order Matching/Buy Order

## GET Get matcher release code (OTP)

GET /api/v1/trading/p2p/get_release_order_code/b4a2991e-ad7a-45ce-b861-c909acadc272

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Order Matching/Sell Order

## POST Match order

POST /api/v1/trading/p2p/match_order

> Body Parameters

```json
{
    "orderId": "312d8ef1-c76c-4ada-a5ad-0a8d91f64472",
    "quantity": 0.005
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» orderId|body|string| yes |none|
|» quantity|body|string| yes |none|
|» paymentMethodId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get advertiser release code (OTP)

GET /api/v1/trading/p2p/get_release_order_code/5954e73c-756e-48fb-b37d-396274e56b99

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Chat

## GET List user chats

GET /api/v1/trading/p2p/chats

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get chats by order ID

GET /api/v1/trading/p2p/chats/a38dcc80-0847-4aff-83e0-8335dd5d3185

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get chat messages

GET /api/v1/trading/p2p/chats/messages/ffdf7d41-9f1e-415a-baff-bade38d2bf6a

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Send chat message

POST /api/v1/trading/p2p/chats/send/ffdf7d41-9f1e-415a-baff-bade38d2bf6a

> Body Parameters

```json
{
    "message": "I have made the payment, please check.",
    "attachmentUrl": ""
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» message|body|string| yes |none|
|» attachmentUrl|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# P2P/Dispute

## PATCH Dispute Matched Order

PATCH /api/v1/trading/p2p/update_matched_order

> Body Parameters

```json
{
    "orderMatchId": "1ec7c0ab-f666-493b-86b7-7c1b44aa5f05",
    "status": "DISPUTED"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Disputed Orders

GET /api/v1/trading/p2p/advertiser_disputed_orders

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading

## GET Get user VIP fee tier & LIM discount

GET /api/v1/trading/user_fee_tier

Returns the user's 30-day trading volume, VIP fee tier, maker/taker bps, and LIM token discount status.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get unified trade history

GET /api/v1/trading/history

Returns trade execution history across Spot, Margin, and Futures markets.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|market_type|query|string| no |spot | margin | futures | all|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|start_date|query|string| no |Start date|
|end_date|query|string| no |End date|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get unified trade execution history (alias)

GET /api/v1/trading/trades/history

Returns trade execution history across Spot, Margin, and Futures markets.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|market_type|query|string| no |spot | margin | futures | all|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get unified order history

GET /api/v1/trading/order_history

Returns order history across Spot, Margin, and Futures markets.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|market_type|query|string| no |spot | margin | futures | all|
|status|query|string| no |open | closed | cancelled | all|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Trading/Market Data

## GET Listed trading pairs

GET /api/v1/trading/listed_pairs

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|query|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Listed networks

GET /api/v1/trading/listed_networks

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Listed currencies

GET /api/v1/trading/listed_currencies

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Listed tokens

GET /api/v1/trading/listed_tokens

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|isTradable|query|string| yes |none|
|blockchain|query|string| yes |none|
|Accept|header|string| no |none|
|Authorization|header|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Platform fees

GET /api/v1/trading/platform_fees

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Historical OHLC candles

GET /api/v1/trading/kline/historical

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| yes |none|
|interval|query|string| yes |none|
|limit|query|string| yes |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET 24hrsMovers

GET /api/v1/trading/24_hours_movers

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get newly listed pairs (alias)

GET /api/v1/trading/new_listings

Returns recently listed trading pairs with 24h metrics.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Trading/Spot

## GET Get Spot Price

GET /api/v1/trading/spot/price

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get User Spot PnL History

GET /GET /api/v1/trading/spot/pnl_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Spot OCO orders

GET /GET /api/v1/trading/spot/ocos

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|status|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Spot/Execution

## POST Place market buy

POST /api/v1/trading/spot/buy

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "quantity": 100,
  "marketUnit": "quote",
  "slippageTolerancePct": 1.0,
  "takeProfit": 98000,
  "stopLoss": 92000,
  "clientOrderId": "spot-mkt-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» quantity|body|integer| yes |none|
|» marketUnit|body|string| yes |none|
|» slippageTolerancePct|body|integer| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place market sell

POST /api/v1/trading/spot/sell

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "quantity": 100,
  "marketUnit": "quote",
  "slippageTolerancePct": 1.0,
  "takeProfit": 98000,
  "stopLoss": 92000,
  "clientOrderId": "spot-mkt-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» quantity|body|integer| yes |none|
|» marketUnit|body|string| yes |none|
|» slippageTolerancePct|body|integer| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place limit buy

POST /api/v1/trading/spot/buy_limit

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "price": 95000.50,
  "quantity": 0.01,
  "timeInForce": "GTC",
  "postOnly": false,
  "takeProfit": 98000,
  "stopLoss": 92000,
  "clientOrderId": "spot-lim-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» price|body|number| yes |none|
|» quantity|body|number| yes |none|
|» timeInForce|body|string| yes |none|
|» postOnly|body|boolean| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place limit sell

POST /api/v1/trading/spot/sell_limit

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "price": 95000.50,
    "quantity": 0.01,
    "timeInForce": "GTC",
    "postOnly": false,
    "takeProfit": 98000,
    "stopLoss": 92000,
    "clientOrderId": "spot-lim-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» price|body|number| yes |none|
|» quantity|body|number| yes |none|
|» timeInForce|body|string| yes |none|
|» postOnly|body|boolean| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|
|» expireTime|body|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place stop buy

POST /api/v1/trading/spot/buy_stop

> Body Parameters

```json
{
    "symbol": "BTCUSDT",
    "side": "BUY",
    "type": "STOP",
    "quantity": 0.001,
    "stopPrice": 65000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» triggerPrice|body|integer| yes |none|
|» stopOrderType|body|string| yes |none|
|» price|body|integer| yes |none|
|» quantity|body|number| yes |none|
|» timeInForce|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place stop sell

POST /api/v1/trading/spot/sell_stop

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "triggerPrice": 96000,
  "stopOrderType": "limit",
  "price": 96100,
  "quantity": 0.01,
  "timeInForce": "GTC"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» triggerPrice|body|integer| yes |none|
|» stopOrderType|body|string| yes |none|
|» price|body|integer| yes |none|
|» quantity|body|number| yes |none|
|» timeInForce|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get My Orders

GET /api/v1/trading/spot/orders

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|limit|query|string| no |none|
|page|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Close Order

POST /api/v1/trading/spot/close_order

> Body Parameters

```json
{
    "orderId": "e2a6e75c-3289-4266-8962-ce32f5a09a1a",
    "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PATCH Modify A Spot Order

PATCH /api/v1/trading/spot/orders/{order_id}

> Body Parameters

```json
{
  "price": 95200,
  "quantity": 0.015,
  "timeInForce": "GTC",
  "postOnly": true,
  "takeProfit": 99000,
  "stopLoss": 91500
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|order_id|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» price|body|integer| yes |none|
|» quantity|body|number| yes |none|
|» timeInForce|body|string| yes |none|
|» postOnly|body|boolean| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Pre-Check Spot Order 

POST /api/v1/trading/spot/pre_check

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "side": "BUY",
  "type": "limit",
  "price": 95000,
  "quantity": 0.01
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» symbol|body|string| yes |none|
|» side|body|string| yes |none|
|» type|body|string| yes |none|
|» price|body|integer| yes |none|
|» quantity|body|number| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Cancel All Orders

POST /api/v1/trading/spot/cancel_all

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Symbol|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Spot/Execution/Batch Orders

## POST Place Spot Batch Order

POST /api/v1/trading/spot/batch

> Body Parameters

```json
{
  "orders": [
    { "symbol": "BTC/USDT", "side": "BUY", "type": "limit", "price": 94500, "quantity": 0.01 },
    { "symbol": "BTC/USDT", "side": "SELL", "type": "limit", "price": 97500, "quantity": 0.01 }
  ]
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» orders|body|[object]| yes |none|
|»» symbol|body|string| yes |none|
|»» side|body|string| yes |none|
|»» type|body|string| yes |none|
|»» price|body|integer| yes |none|
|»» quantity|body|number| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Cancel Multiple Orders

POST /api/v1/trading/spot/batch_cancel

> Body Parameters

```json
{
  "orderIds": ["ord_123", "ord_456"],
  "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» orderIds|body|[string]| yes |none|
|» symbol|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Spot/Execution/OCO (One-Cancels-the-Other)

## POST Place Spot OCO (One-Cancels-the-Other) order

POST /api/v1/trading/spot/ocos

> Body Parameters

```json
{
  "pair": "BTC/USDT",
  "quantity": "0.01",
  "takeProfit": "98000",
  "stopLoss": "92000"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» pair|body|string| yes |none|
|» quantity|body|string| yes |none|
|» takeProfit|body|string| yes |none|
|» stopLoss|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch a single spot OCO order by ID

GET /GET /api/v1/trading/spot/ocos/oco_123456

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Spot/Orders

## GET Get User Spot Orders

GET /GET /api/v1/trading/spot/orders

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|status|query|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|openOnly|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get User Spot Order history

GET /GET /api/v1/trading/spot/order_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Spot/Trades

## GET Recent Trades

GET /api/v1/trading/spot/recent_trades

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|limit|query|number| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get recent spot trades by pair

GET /api/v1/trading/spot/trades/{pair}

Returns recent public trades for the specified spot pair.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|pair|path|string| yes |Trading pair (e.g. BTCUSDT)|
|limit|query|string| no |Max trades to return|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Trading/Futures

## GET Fetch user's Auto-Deleveraging (ADL) ranking

GET /api/v1/trading/futures/adl

Fetch user's Auto-Deleveraging (ADL) ranking

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch futures insurance fund balance

GET /api/v1/trading/futures/insurance

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|coin|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch futures risk-limit tiers By Symbol

GET /api/v1/trading/futures/risk_limit

Fetch futures risk-limit tiers (optional symbol filter).

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get recent futures trades

GET /api/v1/trading/futures/recent_trades

Returns recent public trades for a futures perpetual contract.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| yes |Contract symbol (e.g. BTCUSDT)|
|limit|query|string| no |Max trades|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get recent futures trades by pair

GET /api/v1/trading/futures/trades/{pair}

Returns recent public trades for a futures perpetual contract.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|pair|path|string| yes |Contract symbol (e.g. BTCUSDT)|
|limit|query|string| no |Max trades|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Trading/Futures/Position

## GET Get User Positions

GET /api/v1/trading/futures/positions

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Close futures Position

POST /api/v1/trading/futures/close_position/yuwdywdiywg

> Body Parameters

```json
{
  "symbol": "string",
  "side": "string",
  "type": "string",
  "quantity": "string",
  "leverage": 0
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» side|body|string| yes |none|
|» type|body|string| yes |none|
|» quantity|body|string| yes |none|
|» leverage|body|integer| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Partial. Close Position

POST /api/v1/trading/futures/partial_close/{position_id}

> Body Parameters

```json
{
    "close_quantity": "0.05"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|position_id|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PATCH Update TP/SL on open position

PATCH /api/v1/trading/futures/position/{position_id}/tpsl

> Body Parameters

```json
{
    "take_profit_price": "70000",
    "stop_loss_price": "62000"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|position_id|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Close futures position (by body)

POST /api/v1/trading/futures/close_position

Closes an open futures position at market price.

> Body Parameters

```json
{
    "position_id": "pos-12345"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» position_id|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST Set Futures Position Mode

POST /api/v1/trading/futures/set_position_mode

> Body Parameters

```json
{
  "mode": "hedge" //"one_way"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch the user's current futures position mode

GET /api/v1/trading/futures/position_mode

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Futures/Executions

## POST Place a perpetual futures order

POST /api/v1/trading/futures/place_order

> Body Parameters

```json
{
  "pair": "BTC/USDT",
  "side": "buy",
  "type": "limit",
  "price": 95000.50,
  "quantity": 0.05,
  "leverage": 10,
  "marginMode": "cross",
  "positionMode": "one_way",
  "timeInForce": "GTC",
  "postOnly": false,
  "reduceOnly": false,
  "takeProfit": 99000,
  "stopLoss": 92000,
  "clientOrderId": "fut-lim-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PATCH Modify an open futures order by Order ID

PATCH /api/v1/trading/futures/orders/ord_123456

> Body Parameters

```json
{
  "pair": "BTC/USDT",
  "price": 95250,
  "quantity": 0.08,
  "triggerPrice": 95100,
  "takeProfit": 99500,
  "stopLoss": 91800
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Cancel a single futures order by order Id

DELETE /api/v1/trading/futures/orders/ord_123456

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place batch futures orders

POST /api/v1/trading/futures/batch

Place 1–20 futures orders in a single batch

> Body Parameters

```json
{
  "orders": [
    { "pair": "BTC/USDT", "side": "buy", "type": "limit", "price": 94000, "quantity": 0.02, "leverage": 10 },
    { "pair": "BTC/USDT", "side": "sell", "type": "limit", "price": 98000, "quantity": 0.02, "leverage": 10 }
  ]
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place a Futures Precheck order

POST /api/v1/trading/futures/pre_check

Pre-validate margin requirement and order rules without placing an order.

> Body Parameters

```json
{
  "pair": "BTC/USDT",
  "side": "buy",
  "type": "limit",
  "price": 95000,
  "quantity": 0.05,
  "leverage": 10,
  "marginMode": "cross"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Batch cancel Futures Order

POST /api/v1/trading/futures/batch_cancel

Cancel up to 20 futures orders by orderIds and/or symbol (at least one required).

> Body Parameters

```json
{
  "orderIds": ["ord_123", "ord_456"],
  "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Close All open Futures Orders By Pair

POST /api/v1/trading/futures/cancel_all

Cancel all open futures orders (optional symbol query param; no body).

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Add manual collateral/margin to a specific open position

POST /api/v1/trading/futures/manual_margin

> Body Parameters

```json
{
  "positionId": "pos_123456",
  "amount": "150.00"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Auto-add margin on a position or symbol

GET /api/v1/trading/futures/auto_add_margin

> Body Parameters

```json
{
  "positionId": "pos_123456",
  "symbol": "BTC/USDT",
  "enabled": true
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Futures/Orders

## GET Get User Futures Order History

GET /api/v1/trading/futures/order_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|start_date|query|string| no |none|
|end_date|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get User Futures PNL History

GET /api/v1/trading/futures/pnl_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|reason|query|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch futures fill/execution records.

GET /api/v1/trading/futures/executions

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|cursor|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Futures/Account

## GET Get User Futures Mode

GET /api/v1/trading/futures/get_margin_mode

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Set Futures Mode

POST /api/v1/trading/futures/set_margin_mode

> Body Parameters

```json
{
    "mode": "cross"
}
```

```json
{
    "mode": "isolated"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Access-Control-Request-Headers|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Set Futures Leverage

POST /api/v1/trading/futures/set_leverage

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "leverage": 10
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Futures/Funding Rate

## GET Get Futures Funding Rate

GET /api/v1/trading/futures/funding_rate

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|pair|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin

## GET Get Margin capital flow records

GET /GET /api/v1/trading/margin/capital_flow

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|type|query|string| no |none|
|coin|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get User Realized margin PnL history

GET /api/v1/trading/margin/pnl_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|reason|query|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Account

## GET Get Margin Account

GET /api/v1/trading/margin/account

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Create Account

POST /api/v1/trading/margin/account

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PUT Margin Borrow And Repay Config

PUT /api/v1/trading/margin/settings

> Body Parameters

```json
{
    "auto_borrow_enabled": true,
    "auto_repay_enabled": false
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch auto-borrow, auto-repay, max leverage, and margin mode settings.

GET /api/v1/trading/margin/settings

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Margin Leverages

GET /api/v1/trading/margin/leverage

> Body Parameters

```json

```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PUT Set Margin Leverage

PUT /api/v1/trading/margin/leverage

> Body Parameters

```json
{
    "max_leverage": 1
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Repay Margin

POST /api/v1/trading/margin/repay

> Body Parameters

```json
{
    "asset": "USDT",
    "amount": 500,
    "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» asset|body|string| yes |none|
|» amount|body|number| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Borrow Margin

POST /api/v1/trading/margin/borrow

> Body Parameters

```json
{
    "asset": "USDT",
    "amount": 500,
    "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» asset|body|string| yes |none|
|» amount|body|integer| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PUT Set Margin Mode

PUT /api/v1/trading/margin/mode

> Body Parameters

```json
{
    "mode": "cross"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
404 page not found
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch per-asset margin collateral balances and USD valuations.

GET /api/v1/trading/margin/collateral

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Execution

## POST Place margin market buy

POST /api/v1/trading/margin/buy

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "BUY",
    "type": "MARKET",
    "quantity": 0.01
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» quantity|body|number| yes |none|
|» leverage|body|integer| yes |none|
|» slippageTolerancePct|body|integer| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place margin market sell

POST /api/v1/trading/margin/sell

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "SELL",
    "type": "MARKET",
    "quantity": 0.01
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» quantity|body|number| yes |none|
|» leverage|body|integer| yes |none|
|» slippageTolerancePct|body|integer| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST OCO-(One-Cancels-Other Order)

POST /api/v1/trading/margin/oco

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "order_side": "SELL",
    "tp_trigger_price": "70000",
    "sl_trigger_price": "58000",
    "quantity": "0.1",
    "tp_limit_price": "69900",
    "sl_limit_price": "57900"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» symbol|body|string| yes |none|
|» order_side|body|string| yes |none|
|» tp_trigger_price|body|string| yes |none|
|» tp_limit_price|body|string| yes |none|
|» sl_trigger_price|body|string| yes |none|
|» sl_limit_price|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place margin limit buy

POST /api/v1/trading/margin/buy_limit

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "BUY",
    "type": "LIMIT",
    "quantity": 0.01,
    "price": 60000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» price|body|number| yes |none|
|» quantity|body|number| yes |none|
|» leverage|body|integer| yes |none|
|» marginUsed|body|integer| yes |none|
|» timeInForce|body|string| yes |none|
|» postOnly|body|boolean| yes |none|
|» reduceOnly|body|boolean| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place margin limit sell

POST /api/v1/trading/margin/sell_limit

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "SELL",
    "type": "LIMIT",
    "quantity": 0.01,
    "price": 70000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» price|body|number| yes |none|
|» quantity|body|number| yes |none|
|» leverage|body|integer| yes |none|
|» marginUsed|body|integer| yes |none|
|» timeInForce|body|string| yes |none|
|» postOnly|body|boolean| yes |none|
|» reduceOnly|body|boolean| yes |none|
|» takeProfit|body|integer| yes |none|
|» stopLoss|body|integer| yes |none|
|» clientOrderId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place margin stop sell

POST /api/v1/trading/margin/sell_stop

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "SELL",
    "type": "STOP",
    "quantity": 0.01,
    "stopPrice": 58000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» order_type|body|string| yes |none|
|» trigger_price|body|string| yes |none|
|» limit_price|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place margin stop buy

POST /api/v1/trading/margin/buy_stop

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "side": "BUY",
    "type": "STOP",
    "quantity": 0.01,
    "stopPrice": 65000
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Content-Type|header|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| no |none|
|» symbol|body|string| yes |none|
|» order_type|body|string| yes |none|
|» trigger_price|body|string| yes |none|
|» limit_price|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PATCH Patch A Margin Order

PATCH /PATCH /api/v1/trading/margin/orders/ord_123456

> Body Parameters

```json
{
  "price": 95300,
  "quantity": 0.03,
  "timeInForce": "GTC",
  "postOnly": true,
  "takeProfit": 99000,
  "stopLoss": 91500
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Place a Margin Batch order

POST /api/v1/trading/margin/batch

> Body Parameters

```json
{
  "orders": [
    { "symbol": "BTC/USDT", "side": "BUY", "type": "limit", "price": 94500, "quantity": 0.01, "leverage": 3 },
    { "symbol": "BTC/USDT", "side": "SELL", "type": "limit", "price": 97500, "quantity": 0.01, "leverage": 3 }
  ]
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Pre-validate A Margin Order

POST /api/v1/trading/margin/pre_check

> Body Parameters

```json
{
  "symbol": "BTC/USDT",
  "side": "BUY",
  "type": "limit",
  "price": 95000,
  "quantity": 0.02,
  "leverage": 5
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Batch Cancel Margin Orders

POST /api/v1/trading/margin/batch_cancel

> Body Parameters

```json
{
  "orderIds": ["ord_123", "ord_456"],
  "symbol": "BTC/USDT"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Cancel All Orders By Pair

POST /POST /api/v1/trading/margin/cancel_all

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Cancel a single margin order by order Id

DELETE /api/v1/trading/margin/orders/ord_123456

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Cancel an active TP, SL, or OCO leg by order Id

DELETE /api/v1/trading/margin/conditional/{order_id}

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|order_id|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Execution/TP

## POST Take Profit

POST /api/v1/trading/margin/tp

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "order_side": "SELL",
    "order_type": "MARKET",
    "trigger_price": "65000",
    "quantity": "0.1",
    "limit_price": "64900"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» symbol|body|string| yes |none|
|» order_side|body|string| yes |none|
|» order_type|body|string| yes |none|
|» trigger_price|body|string| yes |none|
|» limit_price|body|string| yes |none|
|» quantity|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Execution/SL

## POST Stop Loss

POST /api/v1/trading/margin/sl

> Body Parameters

```json
{
    "symbol": "BTC/USDT",
    "order_side": "SELL",
    "order_type": "MARKET",
    "trigger_price": "65000",
    "quantity": "0.1",
    "limit_price": "64900"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Trades

## GET Get Margin Trades

GET /GET /api/v1/trading/margin/recent_trades

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Margin Trades by pairs

GET /GET /api/v1/trading/margin/trades/BTCUSDT

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Margin/Orders

## GET Get user margin orders

GET /GET /api/v1/trading/margin/orders

Returns the authenticated user's margin orders filtered by status (`open`, `closed`, `all`).

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |Trading pair filter|
|status|query|string| no |open | closed | all|
|page|query|string| no |Page number|
|limit|query|string| no |Items per page|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|openOnly|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get Margin Order History

GET /GET /api/v1/trading/margin/order_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Fetch all active TP/SL/OCO conditional orders

GET /GET /api/v1/trading/margin/conditional

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Margin Liquidation History

GET /api/v1/trading/margin/liquidation_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get Margin Borrow History

GET /api/v1/trading/margin/borrow_history

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|currency|query|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |none|
|startTime|query|string| no |none|
|endTime|query|string| no |none|
|cursor|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Trading/Bot

## POST Create a trading bot

POST /api/v1/trading/bot/create

> Body Parameters

```json
{}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Stop a trading bot

POST /api/v1/trading/bot/stop

> Body Parameters

```json
{
  "botId": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» botId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Get a trading bot's trade history

POST /api/v1/trading/bot/trading_history

> Body Parameters

```json
{
  "botId": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» botId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET List trading bots

GET /api/v1/trading/bot/list

Returns all grid/automated trading bots created by the authenticated user.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Trading/Favourites

## GET List the authenticated user's favorite trading pairs

GET /api/v1/trading/favorites

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Add a trading pair to favorites

POST /api/v1/trading/favorites/BTC-USDT

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## DELETE Remove a trading pair from favorites

DELETE /api/v1/trading/favorites/{symbol}

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|symbol|path|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# User

## POST Enable Futures

POST /api/v1/users/accept_futures

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get login logs

GET /api/v1/users/login_logs

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| yes |none|
|limit|query|string| yes |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET Get user deails

GET /api/v1/user_details

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|id|query|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Start Tier 1 → Tier 2 KYC upgrade (proof of address); requires Tier 1+

POST /api/v1/users/kyc_upgrade

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# User/Sessions

## GET Get active sessions

GET /api/v1/users/active_sessions

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Revoke session

POST /api/v1/users/revoke_session

Invalidates a specific login session by session ID

> Body Parameters

```json
{
  "sessionId": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» sessionId|body|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

# User/Api

## GET List API keys

GET /api/v1/users/api_keys

Returns all API keys created by the authenticated user

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## POST Create API key

POST /api/v1/users/api_keys

Generates a new API key with specified permissions and coverage for programmatic access

> Body Parameters

```json
{
  "coverage": "string",
  "expires_at": "string",
  "name": "string",
  "permissions": [
    "string"
  ],
  "label": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» coverage|body|string| no |none|
|» expires_at|body|string| no |none|
|» name|body|string| no |none|
|» permissions|body|[string]| no |none|
|» label|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## DELETE Delete API key

DELETE /api/v1/users/api_keys/8553e943-3f2e-4e78-b825-0a8e7d569ce8

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## GET List API keys Permissions

GET /api/v1/users/api_keys/permissions

Returns all API keys created by the authenticated user

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|401|[Unauthorized](https://tools.ietf.org/html/rfc7235#section-3.1)|Unauthorized|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

# User/Settings

## GET Get user settings

GET /api/v1/users/settings

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## PATCH Update app settings

PATCH /api/v1/users/app_settings

Update app-level settings for the authenticated user

> Body Parameters

```json
{
    "antiPhishingCode": "76",
    "chartColor": true,
    "language": "eiusmod ullamco",
    "notificationPreference": {
        "activities": true,
        "news": true,
        "systemMessages": true,
        "tradeNotification": true
    },
    "priceAlerts": {
        "notificationOn": true,
        "priceOn": true
    },
    "timezone": "Pacific/Auckland",
    "tradeFeeDeductions": {
        "useLIMToPayFees": true,
        "useLIMToPayFuturesFees": true,
        "useLIMToPayMarginFees": true
    },
    "tradeOrdersNotificationReminder": {
        "autoBorrowRepayMargin": true,
        "limitOrder": true,
        "marketOrder": true,
        "stopOrder": true
    },
    "transactionNotifications": {
        "futuresNotificationSound": true,
        "futuresTradingNotification": true,
        "spotNotificationSound": true,
        "spotTradingNotification": true
    },
    "withdrawalWhitelist": true
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserSettings](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.usersettings)| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|400|[Bad Request](https://tools.ietf.org/html/rfc7231#section-6.5.1)|Bad Request|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|Internal Server Error|Inline|

### Responses Data Schema

## POST Enable Email Login

POST /api/v1/users/enable_email_otp_login

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## POST Disable Email Login

POST /api/v1/users/disable_email_otp_login

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# User/Settings/Notification

## POST Add Notification token

POST /api/v1/notifications/device-token

> Body Parameters

```json
{
    "deviceToken": "3333-333-333-33",
    "platform": "ios"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

## DELETE Delete Notification Token

DELETE /api/v1/notifications/device-token

> Body Parameters

```json
{
    "deviceToken": ""
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|none|Inline|

### Responses Data Schema

# Health

## GET Liveness probe

GET /health/live

Returns 200 when the process is alive (used by Docker / K8s liveness probe).

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "property1": "string",
  "property2": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» **additionalProperties**|string|false|none||none|

## GET Readiness probe

GET /health/ready

Returns 200 when all upstream dependencies are reachable, 503 otherwise.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|503|[Service Unavailable](https://tools.ietf.org/html/rfc7231#section-6.6.4)|Service Unavailable|Inline|

### Responses Data Schema

# Misc

## GET List supported system languages

GET /api/v1/languages

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET List supported system timezones

GET /api/v1/timezones

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET Ping the gateway

GET /api/v1/ping

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# Earn

## GET List Earn products

GET /api/v1/earn/products

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET List the authenticated user's Earn positions

GET /api/v1/earn/positions

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Subscribe to an Earn product

POST /api/v1/earn/subscribe

> Body Parameters

```json
{
  "productId": "string",
  "amount": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» productId|body|string| yes |none|
|» amount|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Unstake/redeem an Earn position

POST /api/v1/earn/unstake

> Body Parameters

```json
{
  "positionId": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» positionId|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# Support

## POST Open a support ticket

POST /api/v1/trading/support/tickets

> Body Parameters

```json
{
  "subject": "string",
  "message": "string",
  "priority": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» subject|body|string| yes |none|
|» message|body|string| yes |none|
|» priority|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET List the authenticated user's support tickets

GET /api/v1/trading/support/tickets

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## GET Get a support ticket's detail/thread

GET /api/v1/trading/support/tickets/799e0f1d-73eb-4809-a23b-da93d30376e2

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

## POST Reply to a support ticket

POST /api/v1/trading/support/tickets/799e0f1d-73eb-4809-a23b-da93d30376e2/messages

> Body Parameters

```json
{
  "message": "string"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» message|body|string| yes |none|

> Response Examples

> 200 Response

```json
{}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

# Notifications

## GET Get notification history

GET /api/v1/notifications/history

Returns the authenticated user's own past notifications (email/SMS/push), newest first. Currently only covers trading-alert notifications that carry a user_id (order placed/cancelled, TP/SL triggered, margin call, position liquidated) — withdrawal/P2P/spot-order/OTP notifications are not yet included since they're keyed by email/phone at the notification service layer.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|page|query|string| no |none|
|limit|query|string| no |Max 100|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "notifications": [
    {
      "id": "string",
      "user_id": "string",
      "channel": "string",
      "type": "string",
      "title": "string",
      "body": "string",
      "status": "string",
      "created_at": "2019-08-24T14:15:22Z"
    }
  ],
  "currentPage": "string",
  "totalPages": "string",
  "totalRecords": "string"
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|
|500|[Internal Server Error](https://tools.ietf.org/html/rfc7231#section-6.6.1)|data-manager call failed|None|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» notifications|[object]|false|none||none|
|»» id|string|false|none||none|
|»» user_id|string|false|none||none|
|»» channel|string|false|none||email | sms | push|
|»» type|string|false|none||e.g. order_placed, margin_call, position_liquidated|
|»» title|string|false|none||none|
|»» body|string|false|none||none|
|»» status|string|false|none||sent | failed|
|»» created_at|string(date-time)|false|none||none|
|» currentPage|string|false|none||none|
|» totalPages|string|false|none||none|
|» totalRecords|string|false|none||none|

## POST Register device token

POST /api/v1/notifications/device_token

Registers an FCM/APNs push notification device token for the authenticated user.

> Body Parameters

```json
{
    "deviceToken": "fcm_token_example_123",
    "platform": "ios"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» deviceToken|body|string| yes |none|
|» platform|body|string| yes |none|

#### Enum

|Name|Value|
|---|---|
|» platform|ios|
|» platform|android|
|» platform|web|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## DELETE Unregister device token

DELETE /api/v1/notifications/device_token

Removes a registered push notification device token.

> Body Parameters

```json
{
    "deviceToken": "fcm_token_example_123"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» deviceToken|body|string| yes |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## PATCH Mark all notifications as read

PATCH /api/v1/notifications/read_all

Marks all unread notifications for the authenticated user as read.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## GET Get notification by ID

GET /api/v1/notifications/{id}

Fetches a single notification by its ID.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|id|path|string| yes |Notification ID|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## PATCH Mark notification as read

PATCH /api/v1/notifications/{id}/read

Marks a specific notification as read.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|id|path|string| yes |Notification ID|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# WebSocket

## GET WebSocket Upgrade & Connection (/api/v1/ws)

GET /api/v1/ws

Upgrades the HTTP connection to a persistent bi-directional WebSocket connection (`wss://<host>/api/v1/ws` or `wss://<host>/ws`).

### Authentication (provide one):
1. **Query Parameter:** `?auth-token=<jwt>`
2. **Header:** `X-User-AccessToken: <jwt>`
3. **Cookie:** `limiance_session` (HttpOnly browser session)

*(Unauthenticated connections are accepted as read-only guest viewers `viewer-*` for public market data streams.)*

### Client Frame Envelope:
```json
{
  "type": "<message_type>",
  "request_id": "optional-correlation-id",
  "data": { ... }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|auth-token|query|string| no |JWT access token (for browser/mobile WebSocket clients)|
|X-User-AccessToken|header|string| no |JWT access token (alternative to query param)|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# WebSocket/Portfolio & Balances

## POST [WS] Subscribe Portfolio Balance (by account) (get_portfolio_balance)

POST /api/v1/ws/get_portfolio_balance

**WebSocket Message (`get_portfolio_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Streams real-time portfolio balance in USD, NGN, and BTC.

`account` accepts `"spot"`, `"margin"`, `"futures"`, `"funding"`, `"total"`, or `""` (overall).
Pushes an immediate snapshot, instant updates on balance change events, and 30s reconciliation frames.
When `account` is set, emits both `portfolio_balance` and `<account>_portfolio_balance`.

- **Client Frame Type:** `get_portfolio_balance`
- **Server Push Frame Type:** `portfolio_balance`

> Body Parameters

```json
{
    "type": "get_portfolio_balance",
    "data": {
        "account": "spot"
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_portfolio_balance'|
|» data|body|object| no |none|
|»» account|body|string| no |none|

#### Enum

|Name|Value|
|---|---|
|»» account|spot|
|»» account|margin|
|»» account|futures|
|»» account|funding|
|»» account|total|

> Response Examples

> 200 Response

```json
{
    "type": "portfolio_balance",
    "data": {
        "account": "spot",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "1005.42",
            "inNgn": "1658943.00",
            "inBtc": "0.01490000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Spot Balance (shorthand) (get_spot_balance)

POST /api/v1/ws/get_spot_balance

**WebSocket Message (`get_spot_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Shorthand for `get_portfolio_balance` with `account: "spot"` (also accepts `get_spot_portfolio_balance`). Emits `portfolio_balance` and `spot_portfolio_balance`.

- **Client Frame Type:** `get_spot_balance`
- **Server Push Frame Type:** `spot_portfolio_balance`

> Body Parameters

```json
{
    "type": "get_spot_balance",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_spot_balance'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "spot_portfolio_balance",
    "data": {
        "account": "spot",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "1005.42",
            "inNgn": "1658943.00",
            "inBtc": "0.01490000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Margin Balance (shorthand) (get_margin_balance)

POST /api/v1/ws/get_margin_balance

**WebSocket Message (`get_margin_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Shorthand for `get_portfolio_balance` with `account: "margin"` (also accepts `get_margin_portfolio_balance`). Emits `portfolio_balance` and `margin_portfolio_balance`.

- **Client Frame Type:** `get_margin_balance`
- **Server Push Frame Type:** `margin_portfolio_balance`

> Body Parameters

```json
{
    "type": "get_margin_balance",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_margin_balance'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "margin_portfolio_balance",
    "data": {
        "account": "margin",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "500.00",
            "inNgn": "825000.00",
            "inBtc": "0.00740000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Futures Balance (shorthand) (get_futures_balance)

POST /api/v1/ws/get_futures_balance

**WebSocket Message (`get_futures_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Shorthand for `get_portfolio_balance` with `account: "futures"` (also accepts `get_futures_portfolio_balance`). Emits `portfolio_balance` and `futures_portfolio_balance`.

- **Client Frame Type:** `get_futures_balance`
- **Server Push Frame Type:** `futures_portfolio_balance`

> Body Parameters

```json
{
    "type": "get_futures_balance",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_futures_balance'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "futures_portfolio_balance",
    "data": {
        "account": "futures",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "250.00",
            "inNgn": "412500.00",
            "inBtc": "0.00370000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Total Portfolio Balance (shorthand) (get_total_balance)

POST /api/v1/ws/get_total_balance

**WebSocket Message (`get_total_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Shorthand for `get_portfolio_balance` with `account: "total"` (also accepts `get_total_portfolio_balance`). Emits `portfolio_balance` and `total_portfolio_balance`.

- **Client Frame Type:** `get_total_balance`
- **Server Push Frame Type:** `total_portfolio_balance`

> Body Parameters

```json
{
    "type": "get_total_balance",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_total_balance'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "total_portfolio_balance",
    "data": {
        "account": "total",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "1755.42",
            "inNgn": "2896443.00",
            "inBtc": "0.02600000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Portfolio Asset Allocations (get_portfolio_balance_allocations)

POST /api/v1/ws/get_portfolio_balance_allocations

**WebSocket Message (`get_portfolio_balance_allocations`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Streams percentage and NGN value breakdown of each asset in the user's portfolio.

- **Client Frame Type:** `get_portfolio_balance_allocations`
- **Server Push Frame Type:** `portfolio_balance_allocations`

> Body Parameters

```json
{
    "type": "get_portfolio_balance_allocations",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_portfolio_balance_allocations'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "portfolio_balance_allocations",
    "data": {
        "totalValueNGN": "1658943.00",
        "allocations": [
            {
                "symbol": "USDT",
                "name": "Tether",
                "balance": "1000.00",
                "percentage": "99.46",
                "ngnValue": "1650000.00"
            }
        ]
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Paginated Portfolio Holdings (get_portfolio)

POST /api/v1/ws/get_portfolio

**WebSocket Message (`get_portfolio`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Streams paginated asset holdings with balances, USD/NGN valuations, and 24h changes.

- **Client Frame Type:** `get_portfolio`
- **Server Push Frame Type:** `portfolio`

> Body Parameters

```json
{
    "type": "get_portfolio",
    "data": {
        "page": "1",
        "limit": "10",
        "query": ""
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_portfolio'|
|» data|body|object| no |none|
|»» page|body|string| no |none|
|»» limit|body|string| no |none|
|»» query|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "portfolio",
    "data": {
        "success": true,
        "statusCode": 200,
        "data": [],
        "totalPages": 1,
        "currentPage": 1,
        "totalRecords": 5
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Active Futures Positions (get_futures_positions)

POST /api/v1/ws/get_futures_positions

**WebSocket Message (`get_futures_positions`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Streams the user's open futures positions (entry price, mark price, liquidation price, unrealized PnL). Also accepts singular alias `get_futures_position`.

- **Client Frame Type:** `get_futures_positions`
- **Server Push Frame Type:** `futures_positions`

> Body Parameters

```json
{
    "type": "get_futures_positions",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_futures_positions'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "futures_positions",
    "data": {
        "success": true,
        "statusCode": 200,
        "data": []
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Fetch Futures Order History (get_futures_order_history)

POST /api/v1/ws/get_futures_order_history

**WebSocket Message (`get_futures_order_history`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

One-shot WebSocket request returning paginated futures order history.

- **Client Frame Type:** `get_futures_order_history`
- **Server Push Frame Type:** `futures_order_history`

> Body Parameters

```json
{
    "type": "get_futures_order_history",
    "data": {
        "page": "1",
        "limit": "50"
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_futures_order_history'|
|» data|body|object| no |none|
|»» page|body|string| no |none|
|»» limit|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "futures_order_history",
    "data": {
        "success": true,
        "statusCode": 200,
        "data": [],
        "totalPages": 1,
        "currentPage": 1
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Funding Balance (shorthand) (get_funding_balance)

POST /api/v1/ws/get_funding_balance

**WebSocket Message (`get_funding_balance`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Shorthand for `get_portfolio_balance` with `account: "funding"` (also accepts `get_funding_portfolio_balance`). Emits `portfolio_balance` and `funding_portfolio_balance`.

- **Client Frame Type:** `get_funding_balance`
- **Server Push Frame Type:** `funding_portfolio_balance`

> Body Parameters

```json
{
    "type": "get_funding_balance",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_funding_balance'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "funding_portfolio_balance",
    "data": {
        "account": "funding",
        "success": true,
        "statusCode": 200,
        "data": {
            "inUsd": "300.00",
            "inNgn": "495000.00",
            "inBtc": "0.00440000"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Cross-Margin Account Snapshot & PnL (get_margin_account)

POST /api/v1/ws/get_margin_account

**WebSocket Message (`get_margin_account`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Subscribes to cross-margin account snapshots (`margin_account`), including account-level `equity_usd`, `margin_level`, `total_assets_usd`, `total_liability_usd`, and per-asset `free`, `locked`, `borrowed`, `interest`, `net_balance`, `total_liability`.

Note: Live changes are also pushed automatically via `RunMarginAccountEventStream` (`type: "margin_account"`).

- **Client Frame Type:** `get_margin_account`
- **Server Push Frame Type:** `margin_account`

> Body Parameters

```json
{
    "type": "get_margin_account",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_margin_account'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "margin_account",
    "data": {
        "success": true,
        "updatedAt": "2026-10-16T10:00:00Z",
        "data": {
            "equity_usd": "1500.00",
            "margin_level": "2.50",
            "total_assets_usd": "2500.00",
            "total_liability_usd": "1000.00",
            "assets": []
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Subscribe Active Futures Positions (alias get_futures_position) (get_futures_position)

POST /api/v1/ws/get_futures_position

**WebSocket Message (`get_futures_position`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Singular alias for `get_futures_positions`. Streams the user's open futures positions.

- **Client Frame Type:** `get_futures_position`
- **Server Push Frame Type:** `futures_positions`

> Body Parameters

```json
{
    "type": "get_futures_position",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_futures_position'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "futures_positions",
    "data": {
        "success": true,
        "statusCode": 200,
        "data": []
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

# WebSocket/Order Execution

## POST [WS] Subscribe Live User Order Updates (get_user_order_updates)

POST /api/v1/ws/get_user_order_updates

**WebSocket Message (`get_user_order_updates`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Streams real-time order fill, partial fill, and cancellation events (`user_order_update`) for the authenticated user.

- **Client Frame Type:** `get_user_order_updates`
- **Server Push Frame Type:** `user_order_update`

> Body Parameters

```json
{
    "type": "get_user_order_updates",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_user_order_updates'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "user_order_update",
    "data": {
        "order": {
            "id": "ord-123",
            "symbol": "BTCUSDT",
            "status": "FILLED"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Place Spot Order via WebSocket (place_spot_order)

POST /api/v1/ws/place_spot_order

**WebSocket Message (`place_spot_order`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Submits a spot market or limit order directly over WebSocket with low latency (also accepts alias `place_order`). Echoes `request_id` in `order_placed` / `order_rejected`.

- **Client Frame Type:** `place_spot_order`
- **Server Push Frame Type:** `order_placed`

> Body Parameters

```json
{
    "type": "place_spot_order",
    "data": {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "type": "limit",
        "price": 67000,
        "quantity": 0.01,
        "timeInForce": "GTC"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'place_spot_order'|
|» data|body|object| no |none|
|»» symbol|body|string| no |none|
|»» side|body|string| no |none|
|»» type|body|string| no |none|
|»» price|body|number| no |none|
|»» quantity|body|number| no |none|
|»» takeProfit|body|number| no |none|
|»» stopLoss|body|number| no |none|
|»» timeInForce|body|string| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

#### Enum

|Name|Value|
|---|---|
|»» side|BUY|
|»» side|SELL|
|»» type|market|
|»» type|limit|
|»» type|stop_limit|

> Response Examples

> 200 Response

```json
{
    "type": "order_placed",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "symbol": "BTCUSDT",
        "side": "BUY",
        "price": 67000,
        "quantity": 0.01
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Cancel Spot Order via WebSocket (cancel_spot_order)

POST /api/v1/ws/cancel_spot_order

**WebSocket Message (`cancel_spot_order`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Cancels an open spot order over WebSocket (also accepts alias `cancel_order`). Replies with `order_cancelled` or `cancel_rejected`.

- **Client Frame Type:** `cancel_spot_order`
- **Server Push Frame Type:** `order_cancelled`

> Body Parameters

```json
{
    "type": "cancel_spot_order",
    "data": {
        "orderId": "ord-12345"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'cancel_spot_order'|
|» data|body|object| no |none|
|»» orderId|body|string| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

> Response Examples

> 200 Response

```json
{
    "type": "order_cancelled",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "orderId": "ord-12345"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Place Futures Order via WebSocket (place_futures_order)

POST /api/v1/ws/place_futures_order

**WebSocket Message (`place_futures_order`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Submits a futures perpetual order over WebSocket. Replies with `futures_order_placed` or `futures_order_rejected`.

- **Client Frame Type:** `place_futures_order`
- **Server Push Frame Type:** `futures_order_placed`

> Body Parameters

```json
{
    "type": "place_futures_order",
    "data": {
        "pair": "BTCUSDT",
        "side": "BUY",
        "type": "limit",
        "price": 67000,
        "quantity": 0.1,
        "leverage": 10,
        "marginMode": "ISOLATED"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'place_futures_order'|
|» data|body|object| no |none|
|»» pair|body|string| no |none|
|»» side|body|string| no |none|
|»» type|body|string| no |none|
|»» price|body|number| no |none|
|»» quantity|body|number| no |none|
|»» leverage|body|number| no |none|
|»» marginMode|body|string| no |none|
|»» takeProfit|body|number| no |none|
|»» stopLoss|body|number| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

#### Enum

|Name|Value|
|---|---|
|»» side|BUY|
|»» side|SELL|
|»» type|market|
|»» type|limit|
|»» marginMode|ISOLATED|
|»» marginMode|CROSS|

> Response Examples

> 200 Response

```json
{
    "type": "futures_order_placed",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "pair": "BTCUSDT"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Close Futures Position via WebSocket (close_futures_position)

POST /api/v1/ws/close_futures_position

**WebSocket Message (`close_futures_position`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Closes an active futures position at market over WebSocket (also accepts alias `close_position`). Replies with `position_closed` or `close_position_rejected`.

- **Client Frame Type:** `close_futures_position`
- **Server Push Frame Type:** `position_closed`

> Body Parameters

```json
{
    "type": "close_futures_position",
    "data": {
        "positionId": "pos-12345"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'close_futures_position'|
|» data|body|object| no |none|
|»» positionId|body|string| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

> Response Examples

> 200 Response

```json
{
    "type": "position_closed",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "positionId": "pos-12345"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Place Spot Order via WebSocket (alias place_order) (place_order)

POST /api/v1/ws/place_order

**WebSocket Message (`place_order`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Alias for `place_spot_order`. Submits a spot order over WebSocket and replies with `order_placed` or `order_rejected`.

- **Client Frame Type:** `place_order`
- **Server Push Frame Type:** `order_placed`

> Body Parameters

```json
{
    "type": "place_order",
    "data": {
        "symbol": "BTCUSDT",
        "side": "BUY",
        "type": "limit",
        "price": 67000,
        "quantity": 0.01
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'place_order'|
|» data|body|object| no |none|
|»» symbol|body|string| no |none|
|»» side|body|string| no |none|
|»» type|body|string| no |none|
|»» price|body|number| no |none|
|»» quantity|body|number| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

#### Enum

|Name|Value|
|---|---|
|»» side|BUY|
|»» side|SELL|
|»» type|market|
|»» type|limit|
|»» type|stop_limit|

> Response Examples

> 200 Response

```json
{
    "type": "order_placed",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "symbol": "BTCUSDT",
        "side": "BUY",
        "price": 67000,
        "quantity": 0.01
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Cancel Spot Order via WebSocket (alias cancel_order) (cancel_order)

POST /api/v1/ws/cancel_order

**WebSocket Message (`cancel_order`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Alias for `cancel_spot_order`. Cancels an open spot order over WebSocket (`order_cancelled` / `cancel_rejected`).

- **Client Frame Type:** `cancel_order`
- **Server Push Frame Type:** `order_cancelled`

> Body Parameters

```json
{
    "type": "cancel_order",
    "data": {
        "orderId": "ord-12345"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'cancel_order'|
|» data|body|object| no |none|
|»» orderId|body|string| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

> Response Examples

> 200 Response

```json
{
    "type": "order_cancelled",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "orderId": "ord-12345"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Close Futures Position via WebSocket (alias close_position) (close_position)

POST /api/v1/ws/close_position

**WebSocket Message (`close_position`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Alias for `close_futures_position`. Closes an active futures position at market (`position_closed` / `close_position_rejected`).

- **Client Frame Type:** `close_position`
- **Server Push Frame Type:** `position_closed`

> Body Parameters

```json
{
    "type": "close_position",
    "data": {
        "positionId": "pos-12345"
    },
    "request_id": "req-001"
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'close_position'|
|» data|body|object| no |none|
|»» positionId|body|string| no |none|
|» request_id|body|string| no |Optional client correlation ID echoed in the response|

> Response Examples

> 200 Response

```json
{
    "type": "position_closed",
    "request_id": "req-001",
    "data": {
        "success": true,
        "statusCode": 200,
        "positionId": "pos-12345"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

# WebSocket/P2P Chat

## POST [WS] Send P2P Chat Message (chat_message)

POST /api/v1/ws/chat_message

**WebSocket Message (`chat_message`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Saves and broadcasts a chat message to all participants in a P2P order chat.

- **Client Frame Type:** `chat_message`
- **Server Push Frame Type:** `new_message`

> Body Parameters

```json
{
    "type": "chat_message",
    "data": {
        "chat_id": "chat-12345",
        "message": "Payment transferred, please check."
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'chat_message'|
|» data|body|object| no |none|
|»» chat_id|body|string| no |none|
|»» message|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "new_message",
    "data": {
        "chatId": "chat-12345",
        "senderId": "usr-1",
        "content": "Payment transferred, please check."
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Get User P2P Chats (get_chats)

POST /api/v1/ws/get_chats

**WebSocket Message (`get_chats`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Fetches active P2P chats for the authenticated user (optionally filtered by `order_id`).

- **Client Frame Type:** `get_chats`
- **Server Push Frame Type:** `user_chats`

> Body Parameters

```json
{
    "type": "get_chats",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_chats'|
|» data|body|object| no |none|
|»» order_id|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "user_chats",
    "data": {
        "chats": []
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Get P2P Chat Message History (get_chat_messages)

POST /api/v1/ws/get_chat_messages

**WebSocket Message (`get_chat_messages`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Fetches message history for a specific P2P `chat_id`.

- **Client Frame Type:** `get_chat_messages`
- **Server Push Frame Type:** `chat_messages`

> Body Parameters

```json
{
    "type": "get_chat_messages",
    "data": {
        "chat_id": "chat-12345"
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'get_chat_messages'|
|» data|body|object| no |none|
|»» chat_id|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "chat_messages",
    "data": {
        "chatId": "chat-12345",
        "messages": []
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Send P2P Chat Typing Indicator (typing_response)

POST /api/v1/ws/typing_response

**WebSocket Message (`typing_response`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Broadcasts typing status (`is_typing: true|false`) to the counterparty in a P2P chat.

- **Client Frame Type:** `typing_response`
- **Server Push Frame Type:** `user_typing`

> Body Parameters

```json
{
    "type": "typing_response",
    "data": {
        "chat_id": "chat-12345",
        "is_typing": true
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'typing_response'|
|» data|body|object| no |none|
|»» chat_id|body|string| no |none|
|»» is_typing|body|boolean| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "user_typing",
    "data": {
        "chatId": "chat-12345",
        "userId": "usr-1",
        "isTyping": true
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

# WebSocket/Subscriptions

## POST [WS] Unsubscribe From Stream Topic (unsubscribe)

POST /api/v1/ws/unsubscribe

**WebSocket Message (`unsubscribe`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Stops an active stream/poller slot on this connection (also accepts `unSubscribe`).

**Supported `topic` values:**
- `order_book`, `futures_order_book`, `market_data`, `futures_markets`, `trades`, `user_order_updates`
- `candles`, `candles_live` (pass `pair` and `interval`)
- `portfolio`, `portfolio_balance` (optional `account`), `portfolio_balance_allocations`, `margin_account`, `futures_positions`, `funding_rate` (pass `pair`)

- **Client Frame Type:** `unsubscribe`
- **Server Push Frame Type:** `unsubscribed`

> Body Parameters

```json
{
    "type": "unsubscribe",
    "data": {
        "topic": "order_book"
    }
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'unsubscribe'|
|» data|body|object| no |none|
|»» topic|body|string| no |none|
|»» pair|body|string| no |none|
|»» interval|body|string| no |none|
|»» account|body|string| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "unsubscribed",
    "data": {
        "topic": "order_book"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] Unsubscribe From All Active Streams (unsubscribe_all)

POST /api/v1/ws/unsubscribe_all

**WebSocket Message (`unsubscribe_all`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Cancels all active subscriptions and pollers on the current WebSocket connection (also accepts `unsubscribeAll`, `unSubscribeAll`, `unsubscribe-all`).

- **Client Frame Type:** `unsubscribe_all`
- **Server Push Frame Type:** `unsubscribed_all`

> Body Parameters

```json
{
    "type": "unsubscribe_all",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'unsubscribe_all'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "unsubscribed_all",
    "data": {
        "status": "success"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

# WebSocket/Server Push Events

## POST [WS] [Server Push] Order Filled / Execution Event (order_filled)

POST /api/v1/ws/events/order_filled

**WebSocket Message (`order_filled`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Automatically pushed by the server (`RunOrderEventStream`) to all active WebSocket connections of an authenticated user whenever one of their orders is filled or partially filled.

No explicit subscription message is required — authenticating on `/api/v1/ws` automatically routes these events to the user.

- **Client Frame Type:** `order_filled`
- **Server Push Frame Type:** `order_filled`

> Body Parameters

```json
{
    "type": "order_filled",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'order_filled'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "order_filled",
    "data": {
        "order_id": "ord-98765",
        "trade_id": "trd-54321",
        "symbol": "BTCUSDT",
        "side": "BUY",
        "fill_qty": "0.01000000",
        "fill_price": "67450.00",
        "status": "FILLED",
        "role": "TAKER",
        "fee": "0.06745",
        "fee_currency": "USDT",
        "fee_rate": "0.001",
        "timestamp": "2026-10-16T10:15:00Z"
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] [Server Push] Instant Balance Mutation Event (balance_update)

POST /api/v1/ws/events/balance_update

**WebSocket Message (`balance_update`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Automatically pushed by the server (`RunBalanceEventStream` from DataManager) to all active WebSocket connections of an authenticated user whenever any wallet/trading balance changes.

No explicit subscription is required beyond connecting with a valid JWT.

- **Client Frame Type:** `balance_update`
- **Server Push Frame Type:** `balance_update`

> Body Parameters

```json
{
    "type": "balance_update",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'balance_update'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "balance_update",
    "data": {
        "symbol": "USDT",
        "balance_type": "spot",
        "new_balance": "1050.25",
        "delta": "50.25",
        "reason": "trade_settlement",
        "timestamp": 1729073700
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

## POST [WS] [Server Push] Cross-Margin Account & PnL Event (margin_account)

POST /api/v1/ws/events/margin_account

**WebSocket Message (`margin_account`)**

Send this JSON frame over an active `/api/v1/ws` WebSocket connection.

Automatically pushed by the server (`RunMarginAccountEventStream`) to the authenticated user's WebSocket sessions whenever their cross-margin equity, margin level, or liabilities change.

- **Client Frame Type:** `margin_account`
- **Server Push Frame Type:** `margin_account`

> Body Parameters

```json
{
    "type": "margin_account",
    "data": {}
}
```

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|
|body|body|object| yes |none|
|» type|body|string| yes |Must be 'margin_account'|
|» data|body|object| no |none|

> Response Examples

> 200 Response

```json
{
    "type": "margin_account",
    "data": {
        "success": true,
        "updatedAt": "2026-10-16T10:15:00Z",
        "timestamp": 1729073700,
        "data": {
            "user_id": "usr-123",
            "equity_usd": "1500.00",
            "margin_level": "2.50",
            "total_assets_usd": "2500.00",
            "total_liability_usd": "1000.00"
        }
    }
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» type|string|false|none||none|
|» data|object|false|none||none|

# Webhooks

## POST Sumsub KYC webhook

POST /api/v1/webhooks/sumsub

Receives applicant verification status callbacks from Sumsub.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|x-payload-digest|header|string| yes |Sumsub HMAC signature|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST Monnify payment webhook

POST /api/v1/webhooks/monnify

Receives NGN deposit and disbursement settlement callbacks from Monnify.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|monnify-signature|header|string| yes |Monnify HMAC-SHA512 signature|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

## POST cNGN stablecoin webhook

POST /api/v1/webhooks/cngn

Receives mint and redemption status callbacks from cNGN rails.

### Params

|Name|Location|Type|Required|Description|
|---|---|---|---|---|
|limiance_session|cookie|string| no |none|
|Access-Control-Request-Headers|header|string| no |none|
|X-Client-Type|header|string| no |none|

> Response Examples

> 200 Response

```json
{
  "statusCode": 200,
  "success": true,
  "message": "string",
  "data": {}
}
```

### Responses

|HTTP Status Code |Meaning|Description|Data schema|
|---|---|---|---|
|200|[OK](https://tools.ietf.org/html/rfc7231#section-6.3.1)|OK|Inline|

### Responses Data Schema

HTTP Status Code **200**

|Name|Type|Required|Restrictions|Title|description|
|---|---|---|---|---|---|
|» statusCode|integer|false|none||none|
|» success|boolean|false|none||none|
|» message|string|false|none||none|
|» data|object|false|none||none|

# Data Schema

<h2 id="tocS_Bank">Bank</h2>

<a id="schemabank"></a>
<a id="schema_Bank"></a>
<a id="tocSbank"></a>
<a id="tocsbank"></a>

```json
{
  "name": "string",
  "code": "string",
  "ussdTemplate": "string",
  "baseUssdCode": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|name|string|false|none||none|
|code|string|false|none||none|
|ussdTemplate|string|false|none||none|
|baseUssdCode|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Advertiser">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Advertiser</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.advertiser"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Advertiser"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.advertiser"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.advertiser"></a>

```json
{
  "active": true,
  "completionPercentage": "string",
  "firstName": "string",
  "id": "string",
  "lastName": "string",
  "photo": "string",
  "rating": "string",
  "totalOrdersCompleted": "string",
  "verified": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|active|boolean|false|none||none|
|completionPercentage|string|false|none||none|
|firstName|string|false|none||none|
|id|string|false|none||none|
|lastName|string|false|none||none|
|photo|string|false|none||none|
|rating|string|false|none||none|
|totalOrdersCompleted|string|false|none||none|
|verified|boolean|false|none||none|

<h2 id="tocS_Body">Body</h2>

<a id="schemabody"></a>
<a id="schema_Body"></a>
<a id="tocSbody"></a>
<a id="tocsbody"></a>

```json
{
  "code": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|code|string|false|none||none|

<h2 id="tocS_BanksListResponse">BanksListResponse</h2>

<a id="schemabankslistresponse"></a>
<a id="schema_BanksListResponse"></a>
<a id="tocSbankslistresponse"></a>
<a id="tocsbankslistresponse"></a>

```json
{
  "success": true,
  "error": "string",
  "banks": [
    {
      "name": "string",
      "code": "string",
      "ussdTemplate": "string",
      "baseUssdCode": "string"
    }
  ]
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|success|boolean|false|none||none|
|error|string|false|none||none|
|banks|[[Bank](#schemabank)]|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Bank">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Bank</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bank"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Bank"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bank"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bank"></a>

```json
{
  "baseUssdCode": "string",
  "code": "string",
  "name": "string",
  "ussdTemplate": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|baseUssdCode|string|false|none||none|
|code|string|false|none||none|
|name|string|false|none||none|
|ussdTemplate|string|false|none||none|

<h2 id="tocS_TemporaryDepositAccountRequest">TemporaryDepositAccountRequest</h2>

<a id="schematemporarydepositaccountrequest"></a>
<a id="schema_TemporaryDepositAccountRequest"></a>
<a id="tocStemporarydepositaccountrequest"></a>
<a id="tocstemporarydepositaccountrequest"></a>

```json
{
  "symbol": "string",
  "bankCode": "string",
  "amount": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||Asset to credit once the transfer settles (e.g. "NGN", "USDT", "BTC")|
|bankCode|string|true|none||Destination bank code, from GET /wallet/fiat/banks|
|amount|string|true|none||NGN amount to transfer into the virtual account|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BankTransfer">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BankTransfer</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.banktransfer"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BankTransfer"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.banktransfer"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.banktransfer"></a>

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "bankName": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountName|string|false|none||none|
|accountNumber|string|false|none||none|
|bankName|string|false|none||none|

<h2 id="tocS_TemporaryDepositAccountResponse">TemporaryDepositAccountResponse</h2>

<a id="schematemporarydepositaccountresponse"></a>
<a id="schema_TemporaryDepositAccountResponse"></a>
<a id="tocStemporarydepositaccountresponse"></a>
<a id="tocstemporarydepositaccountresponse"></a>

```json
{
  "success": true,
  "error": "string",
  "accountNumber": "string",
  "accountName": "string",
  "bankName": "string",
  "bankCode": "string",
  "accountDurationSeconds": 0,
  "ussdPayment": "string",
  "requestTime": "string",
  "expiresOn": "string",
  "transactionReference": "string",
  "paymentReference": "string",
  "amount": "string",
  "fee": "string",
  "totalPayable": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|success|boolean|false|none||none|
|error|string|false|none||none|
|accountNumber|string|false|none||none|
|accountName|string|false|none||none|
|bankName|string|false|none||none|
|bankCode|string|false|none||none|
|accountDurationSeconds|integer|false|none||none|
|ussdPayment|string|false|none||none|
|requestTime|string|false|none||none|
|expiresOn|string|false|none||none|
|transactionReference|string|false|none||none|
|paymentReference|string|false|none||none|
|amount|string|false|none||none|
|fee|string|false|none||none|
|totalPayable|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BanksListResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BanksListResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bankslistresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.BanksListResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bankslistresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bankslistresponse"></a>

```json
{
  "banks": [
    {
      "baseUssdCode": "string",
      "code": "string",
      "name": "string",
      "ussdTemplate": "string"
    }
  ],
  "error": "string",
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|banks|[[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Bank](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.bank)]|false|none||none|
|error|string|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_DefaultResponse">DefaultResponse</h2>

<a id="schemadefaultresponse"></a>
<a id="schema_DefaultResponse"></a>
<a id="tocSdefaultresponse"></a>
<a id="tocsdefaultresponse"></a>

```json
{
  "statusCode": 0,
  "success": true,
  "message": "string",
  "error": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|statusCode|integer|false|none||none|
|success|boolean|false|none||none|
|message|string|false|none||none|
|error|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceItem">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceItem</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceitem"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceItem"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceitem"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceitem"></a>

```json
{
  "asset_code": "string",
  "asset_type": "string",
  "balance": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|asset_code|string|false|none||none|
|asset_type|string|false|none||none|
|balance|string|false|none||none|

<h2 id="tocS_PayWithCardRequest">PayWithCardRequest</h2>

<a id="schemapaywithcardrequest"></a>
<a id="schema_PayWithCardRequest"></a>
<a id="tocSpaywithcardrequest"></a>
<a id="tocspaywithcardrequest"></a>

```json
{
  "symbol": "string",
  "amount": "string",
  "cardNumber": "string",
  "cardExpiryMonth": "string",
  "cardExpiryYear": "string",
  "cardPin": "string",
  "cardCvv": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||Asset to credit once the charge settles|
|amount|string|true|none||NGN amount to charge|
|cardNumber|string|true|none||none|
|cardExpiryMonth|string|true|none||none|
|cardExpiryYear|string|true|none||none|
|cardPin|string|false|none||none|
|cardCvv|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceresponse"></a>

```json
{
  "data": [
    {
      "asset_code": "string",
      "asset_type": "string",
      "balance": "string"
    }
  ],
  "error": "string",
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|data|[[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBalanceItem](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbalanceitem)]|false|none||none|
|error|string|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_PayWithCardResponse">PayWithCardResponse</h2>

<a id="schemapaywithcardresponse"></a>
<a id="schema_PayWithCardResponse"></a>
<a id="tocSpaywithcardresponse"></a>
<a id="tocspaywithcardresponse"></a>

```json
{
  "success": true,
  "error": "string",
  "responseMessage": "string",
  "paymentStatus": "string",
  "transactionReference": "string",
  "paymentReference": "string",
  "amountPaid": "string",
  "currencyPaid": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|success|boolean|false|none||none|
|error|string|false|none||none|
|responseMessage|string|false|none||none|
|paymentStatus|string|false|none||e.g. PAID/SUCCESS, or a status indicating an OTP/3DS follow-up is required|
|transactionReference|string|false|none||none|
|paymentReference|string|false|none||none|
|amountPaid|string|false|none||none|
|currencyPaid|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBank">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBank</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbank"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBank"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbank"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbank"></a>

```json
{
  "code": "string",
  "name": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|code|string|false|none||none|
|name|string|false|none||none|

<h2 id="tocS_CompleteCardOTPRequest">CompleteCardOTPRequest</h2>

<a id="schemacompletecardotprequest"></a>
<a id="schema_CompleteCardOTPRequest"></a>
<a id="tocScompletecardotprequest"></a>
<a id="tocscompletecardotprequest"></a>

```json
{
  "transactionReference": "string",
  "tokenId": "string",
  "otp": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|transactionReference|string|true|none||none|
|tokenId|string|true|none||none|
|otp|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBanksListResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBanksListResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbankslistresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBanksListResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbankslistresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbankslistresponse"></a>

```json
{
  "banks": [
    {
      "code": "string",
      "name": "string"
    }
  ],
  "error": "string",
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|banks|[[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNBank](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnbank)]|false|none||none|
|error|string|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_CompleteCard3DSRequest">CompleteCard3DSRequest</h2>

<a id="schemacompletecard3dsrequest"></a>
<a id="schema_CompleteCard3DSRequest"></a>
<a id="tocScompletecard3dsrequest"></a>
<a id="tocscompletecard3dsrequest"></a>

```json
{
  "transactionReference": "string",
  "apiKey": "string",
  "cardNumber": "string",
  "cardExpiryMonth": 0,
  "cardExpiryYear": 0,
  "cardCvv": 0,
  "cardPin": 0
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|transactionReference|string|true|none||none|
|apiKey|string|false|none||none|
|cardNumber|string|true|none||none|
|cardExpiryMonth|integer|true|none||none|
|cardExpiryYear|integer|true|none||none|
|cardCvv|integer|true|none||none|
|cardPin|integer|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetwork">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetwork</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetwork"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetwork"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetwork"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetwork"></a>

```json
{
  "id": "string",
  "isDisabled": true,
  "name": "string",
  "short_name": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|id|string|false|none||none|
|isDisabled|boolean|false|none||none|
|name|string|false|none||none|
|short_name|string|false|none||none|

<h2 id="tocS_CardAuthResponse">CardAuthResponse</h2>

<a id="schemacardauthresponse"></a>
<a id="schema_CardAuthResponse"></a>
<a id="tocScardauthresponse"></a>
<a id="tocscardauthresponse"></a>

```json
{
  "success": true,
  "error": "string",
  "status": "string",
  "message": "string",
  "transactionReference": "string",
  "paymentReference": "string",
  "authorizedAmount": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|success|boolean|false|none||none|
|error|string|false|none||none|
|status|string|false|none||none|
|message|string|false|none||none|
|transactionReference|string|false|none||none|
|paymentReference|string|false|none||none|
|authorizedAmount|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetworksResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetworksResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetworksresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetworksResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetworksresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetworksresponse"></a>

```json
{
  "error": "string",
  "networks": [
    {
      "id": "string",
      "isDisabled": true,
      "name": "string",
      "short_name": "string"
    }
  ],
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|error|string|false|none||none|
|networks|[[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNNetwork](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnnetwork)]|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_InitiateFiatWithdrawalRequest">InitiateFiatWithdrawalRequest</h2>

<a id="schemainitiatefiatwithdrawalrequest"></a>
<a id="schema_InitiateFiatWithdrawalRequest"></a>
<a id="tocSinitiatefiatwithdrawalrequest"></a>
<a id="tocsinitiatefiatwithdrawalrequest"></a>

```json
{
  "symbol": "string",
  "amount": "string",
  "bankCode": "string",
  "accountNumber": "string",
  "accountName": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||Asset to deduct from (converted to NGN first if not already NGN)|
|amount|string|true|none||none|
|bankCode|string|true|none||none|
|accountNumber|string|true|none||none|
|accountName|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNRedeemResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNRedeemResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnredeemresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNRedeemResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnredeemresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngnredeemresponse"></a>

```json
{
  "address": "string",
  "amount": "string",
  "error": "string",
  "status": "string",
  "success": true,
  "trxRef": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|address|string|false|none||none|
|amount|string|false|none||none|
|error|string|false|none||none|
|status|string|false|none||none|
|success|boolean|false|none||none|
|trxRef|string|false|none||none|

<h2 id="tocS_CompleteFiatWithdrawalRequest">CompleteFiatWithdrawalRequest</h2>

<a id="schemacompletefiatwithdrawalrequest"></a>
<a id="schema_CompleteFiatWithdrawalRequest"></a>
<a id="tocScompletefiatwithdrawalrequest"></a>
<a id="tocscompletefiatwithdrawalrequest"></a>

```json
{
  "reference": "string",
  "authorizationCode": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|reference|string|true|none||none|
|authorizationCode|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNTemporaryAccountResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNTemporaryAccountResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngntemporaryaccountresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CNGNTemporaryAccountResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngntemporaryaccountresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cngntemporaryaccountresponse"></a>

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "amount": "string",
  "amountExpected": "string",
  "bankCode": "string",
  "bankName": "string",
  "currency": "string",
  "error": "string",
  "expiresAt": "string",
  "fee": "string",
  "narration": "string",
  "paymentReference": "string",
  "reference": "string",
  "status": "string",
  "success": true,
  "vat": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountName|string|false|none||none|
|accountNumber|string|false|none||none|
|amount|string|false|none||none|
|amountExpected|string|false|none||none|
|bankCode|string|false|none||none|
|bankName|string|false|none||none|
|currency|string|false|none||none|
|error|string|false|none||none|
|expiresAt|string|false|none||none|
|fee|string|false|none||none|
|narration|string|false|none||none|
|paymentReference|string|false|none||none|
|reference|string|false|none||none|
|status|string|false|none||none|
|success|boolean|false|none||none|
|vat|string|false|none||none|

<h2 id="tocS_FiatWithdrawalResponse">FiatWithdrawalResponse</h2>

<a id="schemafiatwithdrawalresponse"></a>
<a id="schema_FiatWithdrawalResponse"></a>
<a id="tocSfiatwithdrawalresponse"></a>
<a id="tocsfiatwithdrawalresponse"></a>

```json
{
  "success": true,
  "error": "string",
  "amount": "string",
  "reference": "string",
  "status": "string",
  "dateCreated": "string",
  "transactionReference": "string",
  "destinationAccountName": "string",
  "destinationAccountNumber": "string",
  "destinationBankCode": "string",
  "destinationBankName": "string",
  "narration": "string",
  "currency": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|success|boolean|false|none||none|
|error|string|false|none||none|
|amount|string|false|none||none|
|reference|string|false|none||none|
|status|string|false|none||e.g. SUCCESS, or PENDING_AUTHORIZATION if 2FA disbursement is enabled|
|dateCreated|string|false|none||none|
|transactionReference|string|false|none||none|
|destinationAccountName|string|false|none||none|
|destinationAccountNumber|string|false|none||none|
|destinationBankCode|string|false|none||none|
|destinationBankName|string|false|none||none|
|narration|string|false|none||none|
|currency|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CardAuthResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CardAuthResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cardauthresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CardAuthResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cardauthresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.cardauthresponse"></a>

```json
{
  "authorizedAmount": "string",
  "error": "string",
  "message": "string",
  "paymentReference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|authorizedAmount|string|false|none||none|
|error|string|false|none||none|
|message|string|false|none||none|
|paymentReference|string|false|none||none|
|status|string|false|none||none|
|success|boolean|false|none||none|
|transactionReference|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCard3DSRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCard3DSRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecard3dsrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCard3DSRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecard3dsrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecard3dsrequest"></a>

```json
{
  "apiKey": "string",
  "cardCvv": 0,
  "cardExpiryMonth": 0,
  "cardExpiryYear": 0,
  "cardNumber": "string",
  "cardPin": 0,
  "transactionReference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|apiKey|string|false|none||none|
|cardCvv|integer|true|none||none|
|cardExpiryMonth|integer|true|none||none|
|cardExpiryYear|integer|true|none||none|
|cardNumber|string|true|none||none|
|cardPin|integer|false|none||none|
|transactionReference|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCardOTPRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCardOTPRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecardotprequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteCardOTPRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecardotprequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completecardotprequest"></a>

```json
{
  "otp": "string",
  "tokenId": "string",
  "transactionReference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|otp|string|true|none||none|
|tokenId|string|true|none||none|
|transactionReference|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteFiatWithdrawalRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteFiatWithdrawalRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completefiatwithdrawalrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CompleteFiatWithdrawalRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completefiatwithdrawalrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.completefiatwithdrawalrequest"></a>

```json
{
  "authorizationCode": "string",
  "reference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|authorizationCode|string|true|none||none|
|reference|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ConvertUserTokenRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ConvertUserTokenRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.convertusertokenrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ConvertUserTokenRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.convertusertokenrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.convertusertokenrequest"></a>

```json
{
  "amount": "string",
  "fromSymbol": "string",
  "sourceWallet": "string",
  "toSymbol": "string",
  "userId": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|false|none||none|
|fromSymbol|string|false|none||none|
|sourceWallet|string|false|none||none|
|toSymbol|string|false|none||none|
|userId|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CreateCNGNTemporaryAccountRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CreateCNGNTemporaryAccountRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.createcngntemporaryaccountrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.CreateCNGNTemporaryAccountRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.createcngntemporaryaccountrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.createcngntemporaryaccountrequest"></a>

```json
{
  "amount": "string",
  "narration": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|true|none||none|
|narration|string|false|none||none|
|symbol|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DefaultResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DefaultResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.defaultresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DefaultResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.defaultresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.defaultresponse"></a>

```json
{
  "error": "string",
  "message": "string",
  "statusCode": 0,
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|error|string|false|none||none|
|message|string|false|none||none|
|statusCode|integer|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressEntry">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressEntry</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressentry"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressEntry"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressentry"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressentry"></a>

```json
{
  "address": "string",
  "chain": "string",
  "chainId": 0
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|address|string|false|none||none|
|chain|string|false|none||none|
|chainId|integer|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressresponse"></a>

```json
{
  "addresses": [
    {
      "address": "string",
      "chain": "string",
      "chainId": 0
    }
  ],
  "userIndex": 0
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|addresses|[[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.DepositAddressEntry](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.depositaddressentry)]|false|none||none|
|userIndex|integer|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.FiatWithdrawalResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.FiatWithdrawalResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.fiatwithdrawalresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.FiatWithdrawalResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.fiatwithdrawalresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.fiatwithdrawalresponse"></a>

```json
{
  "amount": "string",
  "currency": "string",
  "dateCreated": "string",
  "destinationAccountName": "string",
  "destinationAccountNumber": "string",
  "destinationBankCode": "string",
  "destinationBankName": "string",
  "error": "string",
  "narration": "string",
  "reference": "string",
  "status": "string",
  "success": true,
  "transactionReference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|false|none||none|
|currency|string|false|none||none|
|dateCreated|string|false|none||none|
|destinationAccountName|string|false|none||none|
|destinationAccountNumber|string|false|none||none|
|destinationBankCode|string|false|none||none|
|destinationBankName|string|false|none||none|
|error|string|false|none||none|
|narration|string|false|none||none|
|reference|string|false|none||none|
|status|string|false|none||none|
|success|boolean|false|none||none|
|transactionReference|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ForgotPasswordRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ForgotPasswordRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.forgotpasswordrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ForgotPasswordRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.forgotpasswordrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.forgotpasswordrequest"></a>

```json
{
  "email": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|email|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateCNGNWithdrawalRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateCNGNWithdrawalRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatecngnwithdrawalrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateCNGNWithdrawalRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatecngnwithdrawalrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatecngnwithdrawalrequest"></a>

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "amount": "string",
  "bankCode": "string",
  "narration": "string",
  "networkId": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountName|string|true|none||none|
|accountNumber|string|true|none||none|
|amount|string|true|none||none|
|bankCode|string|true|none||none|
|narration|string|false|none||none|
|networkId|string|false|none||none|
|symbol|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateFiatWithdrawalRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateFiatWithdrawalRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatefiatwithdrawalrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.InitiateFiatWithdrawalRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatefiatwithdrawalrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.initiatefiatwithdrawalrequest"></a>

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "amount": "string",
  "bankCode": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountName|string|true|none||none|
|accountNumber|string|true|none||none|
|amount|string|true|none||none|
|bankCode|string|true|none||none|
|symbol|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.LoginRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.LoginRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.loginrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.LoginRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.loginrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.loginrequest"></a>

```json
{
  "captchaOutput": "string",
  "emailOrPhone": "string",
  "genTime": "string",
  "lotNumber": "string",
  "passToken": "string",
  "password": "string",
  "rememberMe": true,
  "userAgent": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|captchaOutput|string|true|none||none|
|emailOrPhone|string|true|none||none|
|genTime|string|true|none||none|
|lotNumber|string|true|none||none|
|passToken|string|true|none||none|
|password|string|true|none||none|
|rememberMe|boolean|false|none||none|
|userAgent|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.NotificationPreferences">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.NotificationPreferences</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.notificationpreferences"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.NotificationPreferences"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.notificationpreferences"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.notificationpreferences"></a>

```json
{
  "activities": true,
  "news": true,
  "systemMessages": true,
  "tradeNotification": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|activities|boolean|false|none||none|
|news|boolean|false|none||none|
|systemMessages|boolean|false|none||none|
|tradeNotification|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderMatchRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderMatchRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordermatchrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderMatchRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordermatchrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordermatchrequest"></a>

```json
{
  "matcherId": "string",
  "orderId": "string",
  "paymentMethodId": "string",
  "quantity": 0
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|matcherId|string|false|none||none|
|orderId|string|false|none||none|
|paymentMethodId|string|false|none||none|
|quantity|number|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderType">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderType</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordertype"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderType"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordertype"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordertype"></a>

```json
"market"

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|*anonymous*|string|false|none||none|

#### Enum

|Name|Value|
|---|---|
|*anonymous*|market|
|*anonymous*|limit|
|*anonymous*|stop_buy|
|*anonymous*|stop_sell|
|*anonymous*|buy_limit|
|*anonymous*|sell_limit|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.P2POrderType">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.P2POrderType</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.p2pordertype"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.P2POrderType"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.p2pordertype"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.p2pordertype"></a>

```json
"BUY"

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|*anonymous*|string|false|none||none|

#### Enum

|Name|Value|
|---|---|
|*anonymous*|BUY|
|*anonymous*|SELL|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardrequest"></a>

```json
{
  "amount": "string",
  "cardCvv": "string",
  "cardExpiryMonth": "string",
  "cardExpiryYear": "string",
  "cardNumber": "string",
  "cardPin": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|true|none||none|
|cardCvv|string|true|none||none|
|cardExpiryMonth|string|true|none||none|
|cardExpiryYear|string|true|none||none|
|cardNumber|string|true|none||none|
|cardPin|string|false|none||none|
|symbol|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PayWithCardResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.paywithcardresponse"></a>

```json
{
  "amountPaid": "string",
  "currencyPaid": "string",
  "error": "string",
  "paymentReference": "string",
  "paymentStatus": "string",
  "responseMessage": "string",
  "success": true,
  "transactionReference": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amountPaid|string|false|none||none|
|currencyPaid|string|false|none||none|
|error|string|false|none||none|
|paymentReference|string|false|none||none|
|paymentStatus|string|false|none||none|
|responseMessage|string|false|none||none|
|success|boolean|false|none||none|
|transactionReference|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PriceAlerts">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PriceAlerts</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.pricealerts"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PriceAlerts"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.pricealerts"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.pricealerts"></a>

```json
{
  "notificationOn": true,
  "priceOn": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|notificationOn|boolean|false|none||none|
|priceOn|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.RegisterRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.RegisterRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.registerrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.RegisterRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.registerrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.registerrequest"></a>

```json
{
  "confirmPassword": "string",
  "country": "string",
  "email": "string",
  "firstName": "string",
  "lastName": "string",
  "password": "string",
  "phone": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|confirmPassword|string|true|none||none|
|country|string|true|none||none|
|email|string|true|none||none|
|firstName|string|true|none||none|
|lastName|string|true|none||none|
|password|string|true|none||none|
|phone|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ResetPasswordRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ResetPasswordRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.resetpasswordrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ResetPasswordRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.resetpasswordrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.resetpasswordrequest"></a>

```json
{
  "code": "string",
  "confirmPassword": "string",
  "email": "string",
  "newPassword": "string",
  "otp": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|code|string|false|none||none|
|confirmPassword|string|true|none||none|
|email|string|true|none||none|
|newPassword|string|true|none||none|
|otp|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Review">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Review</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.review"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Review"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.review"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.review"></a>

```json
{
  "orderMatchId": "string",
  "rating": 0,
  "review": "string",
  "userId": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|orderMatchId|string|false|none||none|
|rating|number|false|none||none|
|review|string|false|none||none|
|userId|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.SocialLoginRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.SocialLoginRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.socialloginrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.SocialLoginRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.socialloginrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.socialloginrequest"></a>

```json
{
  "id": "string",
  "rememberMe": true,
  "token": "string",
  "userAgent": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|id|string|true|none||none|
|rememberMe|boolean|false|none||none|
|token|string|true|none||none|
|userAgent|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountrequest"></a>

```json
{
  "amount": "string",
  "bankCode": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|true|none||none|
|bankCode|string|true|none||none|
|symbol|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TemporaryDepositAccountResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.temporarydepositaccountresponse"></a>

```json
{
  "accountDurationSeconds": 0,
  "accountName": "string",
  "accountNumber": "string",
  "amount": "string",
  "bankCode": "string",
  "bankName": "string",
  "error": "string",
  "expiresOn": "string",
  "fee": "string",
  "paymentReference": "string",
  "requestTime": "string",
  "success": true,
  "totalPayable": "string",
  "transactionReference": "string",
  "ussdPayment": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountDurationSeconds|integer|false|none||none|
|accountName|string|false|none||none|
|accountNumber|string|false|none||none|
|amount|string|false|none||none|
|bankCode|string|false|none||none|
|bankName|string|false|none||none|
|error|string|false|none||none|
|expiresOn|string|false|none||none|
|fee|string|false|none||none|
|paymentReference|string|false|none||none|
|requestTime|string|false|none||none|
|success|boolean|false|none||none|
|totalPayable|string|false|none||none|
|transactionReference|string|false|none||none|
|ussdPayment|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TokenConversionRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TokenConversionRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tokenconversionrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TokenConversionRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tokenconversionrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tokenconversionrequest"></a>

```json
{
  "fromAsset": "string",
  "quantity": "string",
  "toAsset": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|fromAsset|string|false|none||The asset to convert from (e.g., "BTC")|
|quantity|string|false|none||The quantity of the from asset to convert|
|toAsset|string|false|none||The asset to convert to (e.g., "ETH")|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeFeeDeductions">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeFeeDeductions</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradefeedeductions"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeFeeDeductions"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradefeedeductions"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradefeedeductions"></a>

```json
{
  "useBNBToPayFees": true,
  "useBNBToPayFuturesFees": true,
  "useBNBToPayMarginFees": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|useBNBToPayFees|boolean|false|none||none|
|useBNBToPayFuturesFees|boolean|false|none||none|
|useBNBToPayMarginFees|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrder">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrder</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeorder"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrder"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeorder"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeorder"></a>

```json
{
  "base": "string",
  "createdAt": "string",
  "id": "string",
  "leverage": 0,
  "liquidated": true,
  "marginUsed": 0,
  "price": 0,
  "quantity": 0,
  "quote": "string",
  "side": "string",
  "status": "string",
  "stopLoss": 0,
  "takeProfit": 0,
  "type": "market",
  "userId": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|base|string|false|none||none|
|createdAt|string|false|none||none|
|id|string|false|none||none|
|leverage|number|false|none||none|
|liquidated|boolean|false|none||none|
|marginUsed|number|false|none||none|
|price|number|false|none||none|
|quantity|number|false|none||none|
|quote|string|false|none||none|
|side|string|false|none||none|
|status|string|false|none||none|
|stopLoss|number|false|none||none|
|takeProfit|number|false|none||none|
|type|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.OrderType](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.ordertype)|false|none||none|
|userId|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrderNotifications">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrderNotifications</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeordernotifications"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrderNotifications"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeordernotifications"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeordernotifications"></a>

```json
{
  "autoBorrowRepayMargin": true,
  "limitOrder": true,
  "marketOrder": true,
  "stopOrder": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|autoBorrowRepayMargin|boolean|false|none||none|
|limitOrder|boolean|false|none||none|
|marketOrder|boolean|false|none||none|
|stopOrder|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransactionNotifications">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransactionNotifications</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transactionnotifications"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransactionNotifications"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transactionnotifications"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transactionnotifications"></a>

```json
{
  "futuresNotificationSound": true,
  "futuresTradingNotification": true,
  "spotNotificationSound": true,
  "spotTradingNotification": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|futuresNotificationSound|boolean|false|none||none|
|futuresTradingNotification|boolean|false|none||none|
|spotNotificationSound|boolean|false|none||none|
|spotTradingNotification|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferBetweenUsersRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferBetweenUsersRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferbetweenusersrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferBetweenUsersRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferbetweenusersrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferbetweenusersrequest"></a>

```json
{
  "amount": "string",
  "destinationWallet": "string",
  "fromUserId": "string",
  "recipientAccount": "string",
  "releaseCode": "string",
  "sourceWallet": "string",
  "symbol": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|false|none||none|
|destinationWallet|string|false|none||none|
|fromUserId|string|false|none||none|
|recipientAccount|string|false|none||none|
|releaseCode|string|false|none||none|
|sourceWallet|string|false|none||none|
|symbol|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferWithinUserRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferWithinUserRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferwithinuserrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransferWithinUserRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferwithinuserrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transferwithinuserrequest"></a>

```json
{
  "amount": 0,
  "fromBalance": "string",
  "symbol": "string",
  "toBalance": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|number|true|none||none|
|fromBalance|string|true|none||none|
|symbol|string|true|none||none|
|toBalance|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateOrderMatch">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateOrderMatch</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateordermatch"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateOrderMatch"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateordermatch"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateordermatch"></a>

```json
{
  "orderMatchId": "string",
  "releaseCode": "string",
  "status": "string",
  "userId": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|orderMatchId|string|false|none||none|
|releaseCode|string|false|none||none|
|status|string|false|none||none|
|userId|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateUserRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateUserRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateuserrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateUserRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateuserrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updateuserrequest"></a>

```json
{
  "country": "string",
  "firstName": "string",
  "lastName": "string",
  "password": "string",
  "phone": "string",
  "photo": "string",
  "username": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|country|string|false|none||none|
|firstName|string|false|none||none|
|lastName|string|false|none||none|
|password|string|false|none||none|
|phone|string|false|none||none|
|photo|string|false|none||none|
|username|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateWhitelistAliasRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateWhitelistAliasRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updatewhitelistaliasrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UpdateWhitelistAliasRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updatewhitelistaliasrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.updatewhitelistaliasrequest"></a>

```json
{
  "address": "string",
  "alias": "string",
  "chain": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|address|string|true|none||none|
|alias|string|true|none||none|
|chain|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserFeeTierSummary">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserFeeTierSummary</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.userfeetiersummary"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserFeeTierSummary"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.userfeetiersummary"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.userfeetiersummary"></a>

```json
{
  "lim_balance": "string",
  "lim_discount_eligible": true,
  "lim_discount_pct": "string",
  "maker_rate_base": "string",
  "maker_rate_effective": "string",
  "taker_rate_base": "string",
  "taker_rate_effective": "string",
  "tier": 0,
  "user_id": "string",
  "volume_30d_usd": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|lim_balance|string|false|none||none|
|lim_discount_eligible|boolean|false|none||none|
|lim_discount_pct|string|false|none||none|
|maker_rate_base|string|false|none||none|
|maker_rate_effective|string|false|none||none|
|taker_rate_base|string|false|none||none|
|taker_rate_effective|string|false|none||none|
|tier|integer|false|none||none|
|user_id|string|false|none||none|
|volume_30d_usd|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserSettings">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserSettings</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.usersettings"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.UserSettings"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.usersettings"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.usersettings"></a>

```json
{
  "antiPhishingCode": "string",
  "chartColor": true,
  "language": "string",
  "notificationPreference": {
    "activities": true,
    "news": true,
    "systemMessages": true,
    "tradeNotification": true
  },
  "priceAlerts": {
    "notificationOn": true,
    "priceOn": true
  },
  "timezone": "string",
  "tradeFeeDeductions": {
    "useBNBToPayFees": true,
    "useBNBToPayFuturesFees": true,
    "useBNBToPayMarginFees": true
  },
  "tradeOrdersNotificationReminder": {
    "autoBorrowRepayMargin": true,
    "limitOrder": true,
    "marketOrder": true,
    "stopOrder": true
  },
  "transactionNotifications": {
    "futuresNotificationSound": true,
    "futuresTradingNotification": true,
    "spotNotificationSound": true,
    "spotTradingNotification": true
  },
  "withdrawalWhitelist": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|antiPhishingCode|string|false|none||none|
|chartColor|boolean|false|none||none|
|language|string|false|none||none|
|notificationPreference|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.NotificationPreferences](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.notificationpreferences)|false|none||none|
|priceAlerts|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.PriceAlerts](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.pricealerts)|false|none||none|
|timezone|string|false|none||none|
|tradeFeeDeductions|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeFeeDeductions](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradefeedeductions)|false|none||none|
|tradeOrdersNotificationReminder|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TradeOrderNotifications](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.tradeordernotifications)|false|none||none|
|transactionNotifications|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.TransactionNotifications](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.transactionnotifications)|false|none||none|
|withdrawalWhitelist|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountrequest"></a>

```json
{
  "accountNumber": "string",
  "bankCode": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountNumber|string|true|none||none|
|bankCode|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountResponse">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountResponse</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountresponse"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyCNGNAccountResponse"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountresponse"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifycngnaccountresponse"></a>

```json
{
  "accountName": "string",
  "accountNumber": "string",
  "bankCode": "string",
  "error": "string",
  "success": true
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|accountName|string|false|none||none|
|accountNumber|string|false|none||none|
|bankCode|string|false|none||none|
|error|string|false|none||none|
|success|boolean|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyEmailRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyEmailRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyemailrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyEmailRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyemailrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyemailrequest"></a>

```json
{
  "email": "string",
  "otp": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|email|string|true|none||none|
|otp|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyLoginSecondFactorRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyLoginSecondFactorRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyloginsecondfactorrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.VerifyLoginSecondFactorRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyloginsecondfactorrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.verifyloginsecondfactorrequest"></a>

```json
{
  "emailOtpCode": "string",
  "loginChallengeToken": "string",
  "rememberMe": true,
  "totpCode": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|emailOtpCode|string|false|none||none|
|loginChallengeToken|string|true|none||none|
|rememberMe|boolean|false|none||none|
|totpCode|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WhitelistAddressRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WhitelistAddressRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.whitelistaddressrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WhitelistAddressRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.whitelistaddressrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.whitelistaddressrequest"></a>

```json
{
  "address": "string",
  "alias": "string",
  "chain": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|address|string|true|none||none|
|alias|string|false|none||none|
|chain|string|true|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WithdrawRequest">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WithdrawRequest</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.withdrawrequest"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.WithdrawRequest"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.withdrawrequest"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.withdrawrequest"></a>

```json
{
  "amount": "string",
  "asset": "string",
  "chain": "string",
  "destinationAddress": "string",
  "idempotencyKey": "string",
  "userId": "string",
  "walletId": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|amount|string|false|none||none|
|asset|string|false|none||none|
|chain|string|false|none||none|
|destinationAddress|string|false|none||none|
|idempotencyKey|string|false|none||IdempotencyKey is a client-supplied unique key (e.g. a UUID) that<br />prevents the same withdrawal from being submitted twice. Passed to<br />the wallet service via gRPC metadata because the gateway's<br />pb.ProcessWithdrawalRequest doesn't carry it yet — re-regenerating<br />the gateway protos requires the build toolchain.|
|userId|string|false|none||none|
|walletId|string|false|none||none|

<h2 id="tocS_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.Order">gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.Order</h2>

<a id="schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.order"></a>
<a id="schema_gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.Order"></a>
<a id="tocSgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.order"></a>
<a id="tocsgitlab_com_limiancetech1_limiance-backend_gateway_internal_core_service_trading.order"></a>

```json
{
  "active": true,
  "advertiser": {
    "active": true,
    "completionPercentage": "string",
    "firstName": "string",
    "id": "string",
    "lastName": "string",
    "photo": "string",
    "rating": "string",
    "totalOrdersCompleted": "string",
    "verified": true
  },
  "allCompletedOrders": 0,
  "asset": "string",
  "assetLogo": "string",
  "completedOrders": 0,
  "createdAt": "string",
  "daysSinceAccountCreation": 0,
  "emailLinked": true,
  "fiat": "string",
  "fixedPrice": 0,
  "floatingPrice": true,
  "fulfilled": true,
  "fulfilledAt": "string",
  "id": "string",
  "maxQuantity": 0,
  "minQuantity": 0,
  "numberLinked": true,
  "paymentDuration": "string",
  "paymentMethod": [
    "string"
  ],
  "quantity": 0,
  "remark": "string",
  "selectedCountry": "string",
  "type": "BUY"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|active|boolean|false|none||none|
|advertiser|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.Advertiser](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.advertiser)|false|none||none|
|allCompletedOrders|integer|false|none||none|
|asset|string|false|none||none|
|assetLogo|string|false|none||none|
|completedOrders|integer|false|none||none|
|createdAt|string|false|none||none|
|daysSinceAccountCreation|integer|false|none||none|
|emailLinked|boolean|false|none||none|
|fiat|string|false|none||none|
|fixedPrice|number|false|none||none|
|floatingPrice|boolean|false|none||none|
|fulfilled|boolean|false|none||none|
|fulfilledAt|string|false|none||none|
|id|string|false|none||none|
|maxQuantity|number|false|none||none|
|minQuantity|number|false|none||none|
|numberLinked|boolean|false|none||none|
|paymentDuration|string|false|none||none|
|paymentMethod|[string]|false|none||none|
|quantity|number|false|none||none|
|remark|string|false|none||none|
|selectedCountry|string|false|none||none|
|type|[gitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.P2POrderType](#schemagitlab_com_limiancetech1_limiance-backend_gateway_internal_core_domain.p2pordertype)|false|none||none|

<h2 id="tocS_internal_core_web_handlers_http_handlers.registerDeviceTokenRequest">internal_core_web_handlers_http_handlers.registerDeviceTokenRequest</h2>

<a id="schemainternal_core_web_handlers_http_handlers.registerdevicetokenrequest"></a>
<a id="schema_internal_core_web_handlers_http_handlers.registerDeviceTokenRequest"></a>
<a id="tocSinternal_core_web_handlers_http_handlers.registerdevicetokenrequest"></a>
<a id="tocsinternal_core_web_handlers_http_handlers.registerdevicetokenrequest"></a>

```json
{
  "deviceToken": "string",
  "platform": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|deviceToken|string|true|none||none|
|platform|string|true|none||none|

<h2 id="tocS_internal_core_web_handlers_http_handlers.unregisterDeviceTokenRequest">internal_core_web_handlers_http_handlers.unregisterDeviceTokenRequest</h2>

<a id="schemainternal_core_web_handlers_http_handlers.unregisterdevicetokenrequest"></a>
<a id="schema_internal_core_web_handlers_http_handlers.unregisterDeviceTokenRequest"></a>
<a id="tocSinternal_core_web_handlers_http_handlers.unregisterdevicetokenrequest"></a>
<a id="tocsinternal_core_web_handlers_http_handlers.unregisterdevicetokenrequest"></a>

```json
{
  "deviceToken": "string"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|deviceToken|string|true|none||none|

<h2 id="tocS_PlaceFuturesOrderRequest">PlaceFuturesOrderRequest</h2>

<a id="schemaplacefuturesorderrequest"></a>
<a id="schema_PlaceFuturesOrderRequest"></a>
<a id="tocSplacefuturesorderrequest"></a>
<a id="tocsplacefuturesorderrequest"></a>

```json
{
  "symbol": "BTCUSDT",
  "side": "BUY",
  "type": "LIMIT",
  "quantity": "0.1",
  "price": "65000",
  "leverage": 10,
  "margin_mode": "ISOLATED",
  "reduce_only": false
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||none|
|side|string|true|none||none|
|type|string|true|none||none|
|quantity|string|true|none||none|
|price|string|false|none||none|
|leverage|integer|false|none||none|
|margin_mode|string|false|none||none|
|reduce_only|boolean|false|none||none|

#### Enum

|Name|Value|
|---|---|
|side|BUY|
|side|SELL|
|type|LIMIT|
|type|MARKET|
|type|STOP_LIMIT|
|type|STOP_MARKET|
|margin_mode|ISOLATED|
|margin_mode|CROSS|

<h2 id="tocS_CloseFuturesPositionRequest">CloseFuturesPositionRequest</h2>

<a id="schemaclosefuturespositionrequest"></a>
<a id="schema_CloseFuturesPositionRequest"></a>
<a id="tocSclosefuturespositionrequest"></a>
<a id="tocsclosefuturespositionrequest"></a>

```json
{
  "position_id": "pos-12345",
  "symbol": "BTCUSDT"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|position_id|string|false|none||none|
|symbol|string|false|none||none|

<h2 id="tocS_PartialClosePositionRequest">PartialClosePositionRequest</h2>

<a id="schemapartialclosepositionrequest"></a>
<a id="schema_PartialClosePositionRequest"></a>
<a id="tocSpartialclosepositionrequest"></a>
<a id="tocspartialclosepositionrequest"></a>

```json
{
  "quantity": "0.05"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|quantity|string|true|none||none|

<h2 id="tocS_ModifyFuturesTPSLRequest">ModifyFuturesTPSLRequest</h2>

<a id="schemamodifyfuturestpslrequest"></a>
<a id="schema_ModifyFuturesTPSLRequest"></a>
<a id="tocSmodifyfuturestpslrequest"></a>
<a id="tocsmodifyfuturestpslrequest"></a>

```json
{
  "take_profit": "72000",
  "stop_loss": "63000"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|take_profit|string|false|none||none|
|stop_loss|string|false|none||none|

<h2 id="tocS_SetFuturesLeverageRequest">SetFuturesLeverageRequest</h2>

<a id="schemasetfuturesleveragerequest"></a>
<a id="schema_SetFuturesLeverageRequest"></a>
<a id="tocSsetfuturesleveragerequest"></a>
<a id="tocssetfuturesleveragerequest"></a>

```json
{
  "symbol": "BTCUSDT",
  "leverage": 20
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||none|
|leverage|integer|true|none||none|

<h2 id="tocS_SetMarginModeRequest">SetMarginModeRequest</h2>

<a id="schemasetmarginmoderequest"></a>
<a id="schema_SetMarginModeRequest"></a>
<a id="tocSsetmarginmoderequest"></a>
<a id="tocssetmarginmoderequest"></a>

```json
{
  "mode": "isolated"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|mode|string|true|none||none|

#### Enum

|Name|Value|
|---|---|
|mode|isolated|
|mode|cross|

<h2 id="tocS_MarginBorrowRepayRequest">MarginBorrowRepayRequest</h2>

<a id="schemamarginborrowrepayrequest"></a>
<a id="schema_MarginBorrowRepayRequest"></a>
<a id="tocSmarginborrowrepayrequest"></a>
<a id="tocsmarginborrowrepayrequest"></a>

```json
{
  "asset": "USDT",
  "amount": "100.0"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|asset|string|true|none||none|
|amount|string|true|none||none|

<h2 id="tocS_PlaceMarginTPRequest">PlaceMarginTPRequest</h2>

<a id="schemaplacemargintprequest"></a>
<a id="schema_PlaceMarginTPRequest"></a>
<a id="tocSplacemargintprequest"></a>
<a id="tocsplacemargintprequest"></a>

```json
{
  "symbol": "BTCUSDT",
  "order_side": "SELL",
  "order_type": "LIMIT",
  "trigger_price": "70000",
  "quantity": "0.1",
  "limit_price": "70100"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||none|
|order_side|string|true|none||none|
|order_type|string|true|none||none|
|trigger_price|string|true|none||none|
|quantity|string|true|none||none|
|limit_price|string|false|none||none|

<h2 id="tocS_PlaceMarginSLRequest">PlaceMarginSLRequest</h2>

<a id="schemaplacemarginslrequest"></a>
<a id="schema_PlaceMarginSLRequest"></a>
<a id="tocSplacemarginslrequest"></a>
<a id="tocsplacemarginslrequest"></a>

```json
{
  "symbol": "BTCUSDT",
  "order_side": "SELL",
  "order_type": "MARKET",
  "trigger_price": "65000",
  "quantity": "0.1",
  "limit_price": "64900"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||none|
|order_side|string|true|none||none|
|order_type|string|true|none||none|
|trigger_price|string|true|none||none|
|quantity|string|true|none||none|
|limit_price|string|false|none||none|

<h2 id="tocS_PlaceMarginOCORequest">PlaceMarginOCORequest</h2>

<a id="schemaplacemarginocorequest"></a>
<a id="schema_PlaceMarginOCORequest"></a>
<a id="tocSplacemarginocorequest"></a>
<a id="tocsplacemarginocorequest"></a>

```json
{
  "symbol": "BTCUSDT",
  "order_side": "SELL",
  "tp_trigger_price": "70000",
  "sl_trigger_price": "65000",
  "quantity": "0.1",
  "tp_limit_price": "70100",
  "sl_limit_price": "64900"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|symbol|string|true|none||none|
|order_side|string|true|none||none|
|tp_trigger_price|string|true|none||none|
|sl_trigger_price|string|true|none||none|
|quantity|string|true|none||none|
|tp_limit_price|string|false|none||none|
|sl_limit_price|string|false|none||none|

<h2 id="tocS_SuspendWalletRequest">SuspendWalletRequest</h2>

<a id="schemasuspendwalletrequest"></a>
<a id="schema_SuspendWalletRequest"></a>
<a id="tocSsuspendwalletrequest"></a>
<a id="tocssuspendwalletrequest"></a>

```json
{
  "reason": "User requested account suspension"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|reason|string|false|none||none|

<h2 id="tocS_ConfirmWithdrawalRequest">ConfirmWithdrawalRequest</h2>

<a id="schemaconfirmwithdrawalrequest"></a>
<a id="schema_ConfirmWithdrawalRequest"></a>
<a id="tocSconfirmwithdrawalrequest"></a>
<a id="tocsconfirmwithdrawalrequest"></a>

```json
{
  "otp_code": "123456"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|otp_code|string|true|none||none|

<h2 id="tocS_FiatQuoteRequest">FiatQuoteRequest</h2>

<a id="schemafiatquoterequest"></a>
<a id="schema_FiatQuoteRequest"></a>
<a id="tocSfiatquoterequest"></a>
<a id="tocsfiatquoterequest"></a>

```json
{
  "source_currency": "NGN",
  "target_currency": "USDT",
  "source_amount": 50000,
  "side": "buy"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|source_currency|string|true|none||none|
|target_currency|string|true|none||none|
|source_amount|number|true|none||none|
|side|string|true|none||none|

#### Enum

|Name|Value|
|---|---|
|side|buy|
|side|sell|

<h2 id="tocS_P2PChatSendRequest">P2PChatSendRequest</h2>

<a id="schemap2pchatsendrequest"></a>
<a id="schema_P2PChatSendRequest"></a>
<a id="tocSp2pchatsendrequest"></a>
<a id="tocsp2pchatsendrequest"></a>

```json
{
  "message": "Payment sent. Please verify and release escrow.",
  "attachment_url": "https://storage.limiance.com/receipts/proof.png"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|message|string|true|none||none|
|attachment_url|string|false|none||none|

<h2 id="tocS_SpotCancelOrderRequest">SpotCancelOrderRequest</h2>

<a id="schemaspotcancelorderrequest"></a>
<a id="schema_SpotCancelOrderRequest"></a>
<a id="tocSspotcancelorderrequest"></a>
<a id="tocsspotcancelorderrequest"></a>

```json
{
  "order_id": "ord-12345",
  "symbol": "BTCUSDT"
}

```

### Attribute

|Name|Type|Required|Restrictions|Title|Description|
|---|---|---|---|---|---|
|order_id|string|true|none||none|
|symbol|string|true|none||none|

