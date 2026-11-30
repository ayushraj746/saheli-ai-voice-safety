import React, { useState } from 'react';
import { INDIAN_LOCATION_PRESETS } from '../data/constants';
import { useGeolocation } from '../hooks/useGeolocation';
import { recordLocationShareConsent } from '../services/apiClient';
import { AdditionalIncidentDetails, GeoLocationData, UiLanguage, UserProfile } from '../types/saheli';

interface LocationScreenProps {
  uiLang: UiLanguage;
  profile: UserProfile;
  initialLocation?: GeoLocationData;
  caseId?: string;
  onBack: () => void;
  onCompleteLocation: (params: {
    location?: GeoLocationData;
    sharedWithTrusted: boolean;
    additionalDetails: AdditionalIncidentDetails;
    publicForumOptIn: boolean;
  }) => void;
}

export const LocationScreen: React.FC<LocationScreenProps> = ({
  uiLang,
  profile,
  initialLocation,
  caseId,
  onBack,
  onCompleteLocation,
}) => {
  const isHi = uiLang === 'hi';
  const {
    location,
    setLocation,
    permissionState,
    loading,
    watching,
    statusMessage,
    requestCurrentLocation,
    toggleLiveWatch,
    searchPlaceOrCoords,
  } = useGeolocation(initialLocation);

  const [placeQuery, setPlaceQuery] = useState('');
  const [zoom, setZoom] = useState(14);
  const [recipientPhone, setRecipientPhone] = useState(profile.trustedContactPhone || '');
  const [shareConsent, setShareConsent] = useState(false);
  const [sharedStatus, setSharedStatus] = useState<string | null>(null);
  const [sharedWithTrusted, setSharedWithTrusted] = useState(false);

  const [vehicleDescription, setVehicleDescription] = useState('');
  const [approximateTime, setApproximateTime] = useState('');
  const [witnessOrCctvNote, setWitnessOrCctvNote] = useState('');
  const [publicForumOptIn, setPublicForumOptIn] = useState(false);

  const handleGridTap = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const rx = (e.clientX - rect.left) / rect.width;
    const ry = (e.clientY - rect.top) / rect.height;

    const baseLat = location?.latitude ?? 25.6127;
    const baseLon = location?.longitude ?? 85.1155;
    const delta = 0.02 * (16 / zoom);

    const newLat = Number((baseLat + (0.5 - ry) * delta).toFixed(5));
    const newLon = Number((baseLon + (rx - 0.5) * delta).toFixed(5));

    setLocation({
      latitude: newLat,
      longitude: newLon,
      accuracyMeters: 15,
      addressLabel: `Manual Pin (${newLat}° N, ${newLon}° E)`,
      localityTag: location?.localityTag || `${newLat.toFixed(3)}° N, ${newLon.toFixed(3)}° E`,
      landmarkNote: location?.landmarkNote,
      source: 'manual_pin',
      updatedAt: new Date().toISOString(),
    });
  };

  const handleShare = async (channel: 'whatsapp' | 'sms' | 'clipboard') => {
    if (!location) {
      setSharedStatus('Please fetch GPS or set a location pin first.');
      return;
    }
    if (!shareConsent) {
      setSharedStatus(
        isHi
          ? 'कृपया पहले लोकेशन साझा करने की सहमति बॉक्स पर टिक करें।'
          : 'Please check the consent box before sharing your location.'
      );
      return;
    }

    const res = await recordLocationShareConsent({
      caseId,
      location,
      channel,
      recipientPhone,
    });

    setSharedWithTrusted(true);
    if (channel === 'clipboard' && navigator.clipboard) {
      await navigator.clipboard.writeText(res.messageText).catch(() => {});
      setSharedStatus('Location message copied to clipboard.');
    } else if (res.shareUrl) {
      window.open(res.shareUrl, '_blank', 'noopener,noreferrer');
      setSharedStatus(`Opened ${channel.toUpperCase()} share link with your explicit consent.`);
    }
  };

  const permBadgeLabel =
    permissionState === 'granted'
      ? 'GPS Allowed'
      : permissionState === 'denied'
      ? 'Permission Denied'
      : permissionState === 'iframe_blocked'
      ? 'Blocked by Frame'
      : 'Permission Ready';

  return (
    <section className="screen-card" aria-label="Location, Additional Details, and Consent">
      <div className="screen-header">
        <button type="button" className="btn-ghost" onClick={onBack}>
          ← {isHi ? 'वापस' : 'Back'}
        </button>
        <h2>{isHi ? 'लोकेशन व अतिरिक्त विवरण' : 'Location & Final Details'}</h2>
        <span className="badge">{permBadgeLabel}</span>
      </div>

      <p className="notice-banner">
        {isHi
          ? 'लोकेशन अनुमति मांगने के लिए नीचे बटन दबाएं। बिना आपकी सहमति के लोकेशन साझा नहीं होती।'
          : 'Tap Allow & Get Live GPS to trigger the browser location prompt. Nothing is shared without your consent.'}
      </p>

      <div className="action-row">
        <button type="button" className="btn-primary" disabled={loading} onClick={requestCurrentLocation}>
          {loading
            ? 'Requesting GPS...'
            : isHi
            ? '📍 अनुमति दें व लाइव GPS लें'
            : '📍 Allow & Get Live GPS'}
        </button>
        <button type="button" className="btn-secondary" onClick={toggleLiveWatch}>
          {watching ? 'Stop Live Watch' : isHi ? 'लाइव ट्रैकिंग' : 'Live Watch'}
        </button>
      </div>

      {statusMessage && <p className="status-note">{statusMessage}</p>}

      <form
        className="inline-form"
        style={{ marginTop: 10 }}
        onSubmit={(e) => {
          e.preventDefault();
          searchPlaceOrCoords(placeQuery);
        }}
      >
        <input
          type="text"
          className="text-input"
          placeholder={
            isHi
              ? 'सही शहर, गाँव या स्थान खोजें (जैसे Paterhi Belsar, Bihar)...'
              : 'Search exact town, village, or paste lat, lng...'
          }
          value={placeQuery}
          onChange={(e) => setPlaceQuery(e.target.value)}
        />
        <button type="submit" className="btn-secondary">
          {isHi ? 'पिन सेट करें' : 'Set Pin'}
        </button>
      </form>

      <div className="preset-strip">
        <span>{isHi ? 'शहर/स्थान प्रीसेट:' : 'Quick locality presets:'}</span>
        <div className="demo-pills">
          {INDIAN_LOCATION_PRESETS.map((preset) => (
            <button
              key={preset.addressLabel}
              type="button"
              className="pill-btn"
              onClick={() => setLocation({ ...preset, updatedAt: new Date().toISOString() })}
            >
              {preset.localityTag}
            </button>
          ))}
        </div>
      </div>

      <div className="map-toolbar">
        <span>
          {isHi ? 'मैप ग्रिड पर टैप करके पिन बदलें' : 'Tap map grid to place/adjust pin'} ({zoom}x)
        </span>
        <div className="zoom-btns">
          <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.max(11, z - 1))}>
            −
          </button>
          <button type="button" className="chip-btn" onClick={() => setZoom((z) => Math.min(18, z + 1))}>
            +
          </button>
        </div>
      </div>

      <div
        className="pin-map-grid"
        role="button"
        tabIndex={0}
        aria-label="Interactive coordinate map grid"
        onClick={handleGridTap}
      >
        <div className="map-pin">📍</div>
      </div>

      {location ? (
        <div className="info-panel">
          <div className="row-between">
            <strong>{location.addressLabel}</strong>
            <a
              href={`https://maps.google.com/?q=${location.latitude},${location.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="link-btn"
            >
              Verify on Map ↗
            </a>
          </div>
          <p>
            Coords: {location.latitude.toFixed(5)}° N, {location.longitude.toFixed(5)}° E • Accuracy:{' '}
            {location.accuracyMeters ? `±${location.accuracyMeters}m` : 'Manual'} ({location.source})
          </p>
        </div>
      ) : (
        <p className="muted-meta">
          No GPS pin set yet. Tap <strong>Allow &amp; Get Live GPS</strong>, search your exact
          town/landmark, or pick a preset.
        </p>
      )}

      <div className="field-group">
        <label className="field-label" htmlFor="landmark-input">
          {isHi ? 'पास का लैंडमार्क (वैकल्पिक)' : 'Nearby Landmark (Optional)'}
        </label>
        <input
          id="landmark-input"
          type="text"
          className="text-input"
          placeholder="e.g., Opposite medical store / Metro Gate 2"
          value={location?.landmarkNote || ''}
          onChange={(e) =>
            setLocation((prev) =>
              prev
                ? { ...prev, landmarkNote: e.target.value }
                : {
                    latitude: 25.6127,
                    longitude: 85.1155,
                    addressLabel: e.target.value,
                    localityTag: e.target.value || 'General Area',
                    landmarkNote: e.target.value,
                    source: 'manual_pin',
                    updatedAt: new Date().toISOString(),
                  }
            )
          }
        />
      </div>

      <div className="info-panel">
        <strong>
          {isHi
            ? 'अतिरिक्त निजी विवरण (वैकल्पिक — केवल आपके केस रिकॉर्ड में सुरक्षित)'
            : 'Additional Incident Details (Optional — Saved Privately to Your Case ID)'}
        </strong>
        <div className="field-group">
          <label className="field-label" htmlFor="vehicle-input">
            {isHi ? 'गाड़ी नंबर या विवरण' : 'Vehicle Number / Description'}
          </label>
          <input
            id="vehicle-input"
            type="text"
            className="text-input"
            placeholder="e.g., Black Splendor bike, BR-01-XX-1234 or partial digits"
            value={vehicleDescription}
            onChange={(e) => setVehicleDescription(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label className="field-label" htmlFor="time-input">
            {isHi ? 'अनुमानित समय' : 'Approximate Time'}
          </label>
          <input
            id="time-input"
            type="text"
            className="text-input"
            placeholder="e.g., Around 7:30 PM today"
            value={approximateTime}
            onChange={(e) => setApproximateTime(e.target.value)}
          />
        </div>
        <div className="field-group">
          <label className="field-label" htmlFor="witness-input">
            {isHi ? 'गवाह या CCTV नोट' : 'Witness / CCTV Note'}
          </label>
          <input
            id="witness-input"
            type="text"
            className="text-input"
            placeholder="e.g., CCTV camera outside pharmacy shop"
            value={witnessOrCctvNote}
            onChange={(e) => setWitnessOrCctvNote(e.target.value)}
          />
        </div>
      </div>

      <div className="share-box">
        <label className="field-label" htmlFor="share-phone">
          {isHi ? 'भरोसेमंद संपर्क नंबर' : 'Trusted Contact Phone'}
        </label>
        <input
          id="share-phone"
          type="tel"
          className="text-input"
          placeholder="+91 98XXXXXXXX"
          value={recipientPhone}
          onChange={(e) => setRecipientPhone(e.target.value)}
        />

        <label className="checkbox-row">
          <input
            type="checkbox"
            checked={shareConsent}
            onChange={(e) => setShareConsent(e.target.checked)}
          />
          <span>
            {isHi
              ? 'मैं अपनी सहमति से यह लोकेशन चुने हुए संपर्क या क्लिपबोर्ड के साथ साझा करना चाहती हूँ।'
              : 'I explicitly consent to share this location with my chosen contact or clipboard.'}
          </span>
        </label>

        <div className="action-row">
          <button type="button" className="btn-secondary" onClick={() => handleShare('whatsapp')}>
            WhatsApp
          </button>
          <button type="button" className="btn-secondary" onClick={() => handleShare('sms')}>
            SMS
          </button>
          <button type="button" className="btn-secondary" onClick={() => handleShare('clipboard')}>
            Copy Link
          </button>
        </div>
        {sharedStatus && <p className="status-note">{sharedStatus}</p>}
      </div>

      <label className="checkbox-row forum-optin-box">
        <input
          type="checkbox"
          checked={publicForumOptIn}
          onChange={(e) => setPublicForumOptIn(e.target.checked)}
        />
        <span>
          {isHi
            ? 'पब्लिक सेफ्टी फ़ोरम में बिना पहचान उजागर किए अलर्ट जोड़ें (नाम, फ़ोन व गाड़ी नंबर स्वतः हटा दिए जाएंगे)।'
            : 'Also post an anonymized safety alert to the Public Safety Forum (your identity and vehicle plate are automatically redacted).'}
        </span>
      </label>

      <button
        type="button"
        className="btn-primary full-width"
        onClick={() =>
          onCompleteLocation({
            location,
            sharedWithTrusted,
            additionalDetails: {
              vehicleDescription: vehicleDescription.trim() || undefined,
              approximateTime: approximateTime.trim() || undefined,
              witnessOrCctvNote: witnessOrCctvNote.trim() || undefined,
            },
            publicForumOptIn,
          })
        }
      >
        {isHi ? 'केस जनरेट करें व ट्रैक करें →' : 'Create & Track Case →'}
      </button>
    </section>
  );
};
