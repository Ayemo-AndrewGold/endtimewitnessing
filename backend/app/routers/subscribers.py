from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import no_cache, require_editor
from app.models.base import utc_now
from app.models.subscriber import Subscriber, generate_unsubscribe_token
from app.schemas.subscriber import (
    SubscribeRequest,
    SubscribeResponse,
    SubscriberAdminUpdate,
    SubscriberOut,
    UnsubscribeRequest,
    UnsubscribeResponse,
)

router = APIRouter(prefix="/subscribers", tags=["Subscribers"], dependencies=[Depends(no_cache)])


@router.post("", response_model=SubscribeResponse, status_code=status.HTTP_201_CREATED)
def subscribe(payload: SubscribeRequest, db: Session = Depends(get_db)):
    normalized_email = str(payload.email).strip().lower()
    existing = db.query(Subscriber).filter(Subscriber.email == normalized_email).first()
    if existing:
        if not existing.active:
            existing.active = True
            existing.consent_given = True
            existing.consent_at = utc_now()
            existing.unsubscribed_at = None
            if not existing.unsubscribe_token:
                existing.unsubscribe_token = generate_unsubscribe_token()
            db.commit()
            return SubscribeResponse(
                status="resubscribed",
                message="Welcome back! You're subscribed to receive new EndtimeWitness writings.",
                email=normalized_email,
            )
        return SubscribeResponse(
            status="already_subscribed",
            message="You're already on the list — we'll send new writings your way.",
            email=normalized_email,
        )

    subscriber = Subscriber(
        email=normalized_email,
        consent_given=True,
        consent_at=utc_now(),
        active=True,
        unsubscribe_token=generate_unsubscribe_token(),
        unsubscribed_at=None,
    )
    db.add(subscriber)
    db.commit()
    return SubscribeResponse(
        status="subscribed",
        message="Thank you for subscribing. New writings will be sent to your inbox.",
        email=normalized_email,
    )


@router.post("/unsubscribe", response_model=UnsubscribeResponse)
def unsubscribe(payload: UnsubscribeRequest, db: Session = Depends(get_db)):
    if payload.token:
        existing = (
            db.query(Subscriber)
            .filter(Subscriber.unsubscribe_token == payload.token)
            .first()
        )
        if not existing:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="This unsubscribe link is invalid or has expired.",
            )
        if not existing.active:
            return UnsubscribeResponse(
                status="already_unsubscribed",
                message="You are already unsubscribed from EndtimeWitness emails.",
            )
        existing.active = False
        existing.unsubscribed_at = utc_now()
        db.commit()
        return UnsubscribeResponse(
            status="unsubscribed",
            message="You have been unsubscribed from EndtimeWitness emails.",
        )

    # Email-based unsubscribe stays non-enumerating so callers cannot probe the list.
    normalized_email = str(payload.email).strip().lower()
    existing = db.query(Subscriber).filter(Subscriber.email == normalized_email).first()
    if existing and existing.active:
        existing.active = False
        existing.unsubscribed_at = utc_now()
        db.commit()
    return UnsubscribeResponse(
        status="unsubscribed",
        message="If that email was on our list, it has been unsubscribed.",
    )


@router.get("/admin", response_model=list[SubscriberOut], dependencies=[Depends(require_editor)])
def list_subscribers(db: Session = Depends(get_db)):
    return db.query(Subscriber).order_by(Subscriber.created_at.desc()).all()


@router.patch(
    "/admin/{subscriber_id}",
    response_model=SubscriberOut,
    dependencies=[Depends(require_editor)],
)
def update_subscriber(
    subscriber_id: int,
    payload: SubscriberAdminUpdate,
    db: Session = Depends(get_db),
):
    subscriber = db.get(Subscriber, subscriber_id)
    if not subscriber:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscriber not found")
    if payload.active:
        subscriber.active = True
        subscriber.consent_given = True
        subscriber.consent_at = utc_now()
        subscriber.unsubscribed_at = None
        if not subscriber.unsubscribe_token:
            subscriber.unsubscribe_token = generate_unsubscribe_token()
    else:
        subscriber.active = False
        subscriber.unsubscribed_at = utc_now()
    db.commit()
    db.refresh(subscriber)
    return subscriber


@router.delete(
    "/admin/{subscriber_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_editor)],
)
def delete_subscriber(subscriber_id: int, db: Session = Depends(get_db)):
    subscriber = db.get(Subscriber, subscriber_id)
    if not subscriber:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Subscriber not found")
    db.delete(subscriber)
    db.commit()
