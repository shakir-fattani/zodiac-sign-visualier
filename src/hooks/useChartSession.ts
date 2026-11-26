import { useCallback, useRef, useState } from 'react';
import type { NatalChart } from '../astro/chart';
import type { BoundaryNote, LagnaChange, RangeRow } from '../astro/sensitivity';
import {
  formToBirthInput,
  rangeBoundsFromForm,
  validateBirthForm,
  hasErrors,
  type BirthFormFields,
  type BirthFormErrors,
} from '../lib/birthInput';

export interface ChartSession {
  chart: NatalChart | null;
  boundaryNotes: BoundaryNote[];
  rangeRows: RangeRow[];
  lagnaChangeList: LagnaChange[];
  formErrors: BirthFormErrors;
  submitError: string | null;
  usedRangeMidpoint: boolean;
  lastFields: BirthFormFields | null;
  computing: boolean;
  submit: (fields: BirthFormFields) => void;
}

/** Owns chart computation for the page: validates the form, lazy-loads the astro core, and keeps the latest result. */
export function useChartSession(): ChartSession {
  const [chart, setChart] = useState<NatalChart | null>(null);
  const [boundaryNotes, setBoundaryNotes] = useState<BoundaryNote[]>([]);
  const [rangeRows, setRangeRows] = useState<RangeRow[]>([]);
  const [lagnaChangeList, setLagnaChangeList] = useState<LagnaChange[]>([]);
  const [formErrors, setFormErrors] = useState<BirthFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [usedRangeMidpoint, setUsedRangeMidpoint] = useState(false);
  const [lastFields, setLastFields] = useState<BirthFormFields | null>(null);
  const [computing, setComputing] = useState(false);
  const requestIdRef = useRef(0);

  const submit = useCallback((fields: BirthFormFields) => {
    const errors = validateBirthForm(fields);
    setFormErrors(errors);
    if (hasErrors(errors)) {
      setSubmitError(null);
      return;
    }
    setComputing(true);
    const requestId = (requestIdRef.current += 1);
    const isStale = (): boolean => requestId !== requestIdRef.current;
    void (async () => {
      try {
        const input = formToBirthInput(fields);
        const [{ computeNatalChart }, sens] = await Promise.all([
          import('../astro/chart'),
          import('../astro/sensitivity'),
        ]);
        if (isStale()) return;
        const next = computeNatalChart(input);
        const notes = sens.boundarySensitivity(input);
        setChart(next);
        setBoundaryNotes(notes);
        setSubmitError(null);
        setLastFields(fields);
        setUsedRangeMidpoint(fields.timeMode === 'range');
        const bounds = rangeBoundsFromForm(fields);
        if (bounds) {
          const rows = sens.ascendantRangeTable(input, bounds.from, bounds.to);
          setRangeRows(rows);
          setLagnaChangeList(sens.lagnaChanges(input, rows));
        } else {
          setRangeRows([]);
          setLagnaChangeList([]);
        }
      } catch (err) {
        if (isStale()) return;
        const message = err instanceof RangeError ? err.message : 'Unable to calculate chart';
        setSubmitError(message);
      } finally {
        if (!isStale()) setComputing(false);
      }
    })();
  }, []);

  return {
    chart,
    boundaryNotes,
    rangeRows,
    lagnaChangeList,
    formErrors,
    submitError,
    usedRangeMidpoint,
    lastFields,
    computing,
    submit,
  };
}