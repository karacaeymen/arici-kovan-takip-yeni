import { useCallback, useState } from 'react';

import type { Apiary } from '../../../domain/entities/apiary';
import {
  type ApiaryFormErrors,
  type ApiaryFormValues,
  type ApiaryLocationValue,
  EMPTY_APIARY_FORM,
  getApiaryService,
  toFormValues,
} from '../services';

import { useLocationPermission } from './useLocationPermission';
import { useNoteDictation } from './useNoteDictation';

// Arılık ekleme ve düzenleme formu (TODO.md T2.2). İki ekran aynı formu ve bu hook'u kullanır.
// Doğrulama serviste (domain şeması); hook yalnızca değerleri ve hata türlerini tutar.

export type ApiaryFormTarget =
  | { mode: 'create'; businessId: string | null }
  /** Düzenlenecek arılık; yüklenene kadar `null`. */
  | { mode: 'edit'; apiary: Apiary | null };

const manualFrom = (location: ApiaryLocationValue): ApiaryLocationValue =>
  location.kind === 'manual' ? location : { kind: 'manual', latitude: '', longitude: '' };

export function useApiaryForm(target: ApiaryFormTarget) {
  const service = getApiaryService();
  const permission = useLocationPermission();
  const editing = target.mode === 'edit' ? target.apiary : null;
  const [values, setValues] = useState<ApiaryFormValues>(EMPTY_APIARY_FORM);
  const [errors, setErrors] = useState<ApiaryFormErrors>({});
  const [failed, setFailed] = useState(false);
  const [consentVisible, setConsentVisible] = useState(false);

  // Düzenlemede kayıt yüklenince form bir kez doldurulur. Sonraki değişiklikler (ör. senkron)
  // kullanıcının yazdıklarının üstüne yazılmaz.
  const [loadedId, setLoadedId] = useState<string | null>(null);
  if (editing && editing.id !== loadedId) {
    setLoadedId(editing.id);
    setValues(toFormValues(editing));
  }

  const clearErrors = useCallback((keys: (keyof ApiaryFormErrors)[]) => {
    setErrors((current) => {
      const next = { ...current };
      for (const key of keys) delete next[key];
      return next;
    });
    setFailed(false);
  }, []);

  const change = (patch: Partial<ApiaryFormValues>, clear: (keyof ApiaryFormErrors)[]) => {
    setValues((current) => ({ ...current, ...patch }));
    clearErrors(clear);
  };

  const setLocation = (location: ApiaryLocationValue) =>
    change({ location }, ['latitude', 'longitude']);

  const locate = async () => {
    setConsentVisible(false);
    const result = await permission.locate();
    if (result.ok) {
      const { latitude, longitude } = result.coordinates;
      setLocation({ kind: 'gps', latitude, longitude });
    } else if (result.reason === 'permission_denied') {
      // İzin verilmedi: konum elle girilir.
      setValues((current) => ({ ...current, location: manualFrom(current.location) }));
    }
  };

  const setManual = (field: 'latitude' | 'longitude', text: string) =>
    setValues((current) => {
      const location = manualFrom(current.location);
      return { ...current, location: { ...location, [field]: text } as ApiaryLocationValue };
    });

  /** Kaydeder; başarılıysa kaydı, değilse `null` döner (hatalar `errors`'ta). */
  const submit = (): Apiary | null => {
    try {
      const result =
        target.mode === 'edit'
          ? target.apiary
            ? service.update(target.apiary, values)
            : null
          : target.businessId
            ? service.create(target.businessId, values)
            : null;
      if (result === null) {
        setFailed(true);
        return null;
      }
      if (!result.ok) {
        setErrors(result.errors);
        return null;
      }
      return result.apiary;
    } catch {
      setFailed(true);
      return null;
    }
  };

  const setNotes = (notes: string) => change({ notes }, ['notes']);
  const dictation = useNoteDictation(values.notes, setNotes);

  return {
    values,
    errors,
    /** Kayıt beklenmedik biçimde başarısız oldu (ör. işletme henüz yüklenmedi). */
    failed,
    ready: target.mode === 'create' ? target.businessId !== null : target.apiary !== null,
    setName: (name: string) => change({ name }, ['name']),
    setNotes,
    /** Not alanına sesle yazma (mikrofon düğmesi). */
    dictation,
    setClimateProfile: (climateProfileCode: string | null) => change({ climateProfileCode }, []),
    location: {
      value: values.location,
      locating: permission.locating,
      failure: permission.failure,
      canAskAgain: permission.canAskAgain,
      consentVisible,
      /** "Konumu al": izin varsa doğrudan, yoksa önce açık rıza paneli. */
      request: () => {
        permission.clearFailure();
        if (permission.granted) void locate();
        else setConsentVisible(true);
      },
      allow: () => void locate(),
      chooseManual: () => {
        setConsentVisible(false);
        permission.clearFailure();
        setLocation(manualFrom(values.location));
      },
      closeConsent: () => setConsentVisible(false),
      openSettings: () => {
        setConsentVisible(false);
        permission.openSettings();
      },
      setLatitude: (text: string) => {
        setManual('latitude', text);
        clearErrors(['latitude']);
      },
      setLongitude: (text: string) => {
        setManual('longitude', text);
        clearErrors(['longitude']);
      },
      clear: () => {
        permission.clearFailure();
        setLocation({ kind: 'none' });
      },
    },
    submit,
  };
}

export type ApiaryFormView = ReturnType<typeof useApiaryForm>;
