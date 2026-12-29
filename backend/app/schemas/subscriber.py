from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, field_validator, model_validator


class SubscribeRequest(BaseModel):
    email: EmailStr
    consent: bool

    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    @field_validator("consent")
    @classmethod
    def require_consent(cls, value: bool) -> bool:
        if not value:
            raise ValueError("Consent is required to receive writings by email.")
        return value


class SubscribeResponse(BaseModel):
    status: str
    message: str
    email: str


class UnsubscribeRequest(BaseModel):
    token: str | None = None
    email: EmailStr | None = None

    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    @model_validator(mode="after")
    def require_token_or_email(self) -> "UnsubscribeRequest":
        if not self.token and not self.email:
            raise ValueError("Please provide an unsubscribe token or email address.")
        return self


class UnsubscribeResponse(BaseModel):
    status: str
    message: str


class SubscriberAdminUpdate(BaseModel):
    active: bool

    model_config = ConfigDict(extra="forbid")


class SubscriberOut(BaseModel):
    id: int
    email: str
    consent_given: bool
    consent_at: datetime
    active: bool
    unsubscribed_at: datetime | None = None
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)
