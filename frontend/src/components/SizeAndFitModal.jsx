import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Ruler, Sparkles, Check, ArrowRight, TableProperties } from 'lucide-react';
import { Modal, Button } from './ui';
import { toast } from '../lib/notify';
import {
  APPAREL_SIZE_CHART,
  cmToInches,
  inchesToCm,
  kgToLbs,
  lbsToKg,
  recommendApparelFit,
  recommendBeautySize,
} from '../lib/fitFinder';

function SizeAndFitModal({
  isOpen,
  onClose,
  initialTab = 'clothing',
  currentSize = 'M',
  productName = '',
  onApplySize = null,
}) {
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(initialTab === 'beauty' ? 'beauty' : 'clothing');
  const [unit, setUnit] = useState('metric'); // 'metric' | 'imperial'
  const [showChart, setShowChart] = useState(false);

  // Clothing measurements (stored canonically in cm & kg)
  const [heightCm, setHeightCm] = useState(170);
  const [weightKg, setWeightKg] = useState(64);
  const [chestCm, setChestCm] = useState(94);
  const [waistCm, setWaistCm] = useState(79);
  const [fitPreference, setFitPreference] = useState('true');
  const [garmentType, setGarmentType] = useState('tailoring');

  // Beauty ritual preferences
  const [skinType, setSkinType] = useState('balanced');
  const [frequency, setFrequency] = useState('twice');
  const [horizon, setHorizon] = useState('standard');
  const [climate, setClimate] = useState('temperate');

  const apparelResult = useMemo(
    () =>
      recommendApparelFit({
        heightCm,
        weightKg,
        chestCm,
        waistCm,
        fitPreference,
        garmentType,
      }),
    [heightCm, weightKg, chestCm, waistCm, fitPreference, garmentType]
  );

  const beautyResult = useMemo(
    () =>
      recommendBeautySize({
        skinType,
        frequency,
        horizon,
        climate,
      }),
    [skinType, frequency, horizon, climate]
  );

  const handleApplyRecommendedSize = () => {
    if (onApplySize) {
      onApplySize(apparelResult.recommendedSize);
      toast.success(`Size ${apparelResult.recommendedSize} selected for your fit`);
      onClose();
    } else {
      onClose();
      navigate('/fashion');
    }
  };

  const displayLength = (cmVal) =>
    unit === 'metric' ? `${Math.round(cmVal)} cm` : `${cmToInches(cmVal)} in`;

  const displayWeight = (kgVal) =>
    unit === 'metric' ? `${Math.round(kgVal)} kg` : `${kgToLbs(kgVal)} lbs`;

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Size & Fit Finder"
      size="lg"
      className="moises-fit-modal"
    >
      <div className="moises-fit-finder" data-lenis-prevent="true">
        {productName && (
          <p className="moises-fit-finder__context">
            Calibrating fit guidance for <strong>{productName}</strong>
          </p>
        )}

        {/* Mode Switcher */}
        <div className="moises-fit-finder__toolbar">
          <div className="moises-segmented" role="tablist" aria-label="Fit guide categories">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'clothing'}
              onClick={() => setActiveTab('clothing')}
              className={`moises-segmented__btn ${activeTab === 'clothing' ? 'is-active' : ''}`}
            >
              <Ruler size={14} aria-hidden="true" />
              <span>Apparel Fit</span>
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'beauty'}
              onClick={() => setActiveTab('beauty')}
              className={`moises-segmented__btn ${activeTab === 'beauty' ? 'is-active' : ''}`}
            >
              <Sparkles size={14} aria-hidden="true" />
              <span>Beauty Volume</span>
            </button>
          </div>

          {activeTab === 'clothing' && (
            <div className="moises-fit-finder__unit-toggle" role="group" aria-label="Measurement units">
              <button
                type="button"
                aria-pressed={unit === 'metric'}
                onClick={() => setUnit('metric')}
                className={`moises-fit-finder__unit-btn ${unit === 'metric' ? 'is-active' : ''}`}
              >
                cm / kg
              </button>
              <button
                type="button"
                aria-pressed={unit === 'imperial'}
                onClick={() => setUnit('imperial')}
                className={`moises-fit-finder__unit-btn ${unit === 'imperial' ? 'is-active' : ''}`}
              >
                in / lbs
              </button>
            </div>
          )}
        </div>

        {activeTab === 'clothing' ? (
          <div className="moises-fit-finder__grid">
            {/* Left: Measurements & Preferences */}
            <div className="moises-fit-finder__controls">
              <div className="moises-fit-finder__field">
                <div className="moises-fit-finder__label-row">
                  <label htmlFor="fit-height">Height</label>
                  <span className="tabular-nums">{displayLength(heightCm)}</span>
                </div>
                <input
                  id="fit-height"
                  type="range"
                  min={unit === 'metric' ? 148 : 58}
                  max={unit === 'metric' ? 198 : 78}
                  step={unit === 'metric' ? 1 : 0.5}
                  value={unit === 'metric' ? heightCm : cmToInches(heightCm)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setHeightCm(unit === 'metric' ? val : inchesToCm(val));
                  }}
                  className="moises-fit-finder__range"
                />
              </div>

              <div className="moises-fit-finder__field">
                <div className="moises-fit-finder__label-row">
                  <label htmlFor="fit-weight">Weight</label>
                  <span className="tabular-nums">{displayWeight(weightKg)}</span>
                </div>
                <input
                  id="fit-weight"
                  type="range"
                  min={unit === 'metric' ? 42 : 92}
                  max={unit === 'metric' ? 125 : 275}
                  step={1}
                  value={unit === 'metric' ? Math.round(weightKg) : kgToLbs(weightKg)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setWeightKg(unit === 'metric' ? val : lbsToKg(val));
                  }}
                  className="moises-fit-finder__range"
                />
              </div>

              <div className="moises-fit-finder__field">
                <div className="moises-fit-finder__label-row">
                  <label htmlFor="fit-chest">Chest / Bust</label>
                  <span className="tabular-nums">{displayLength(chestCm)}</span>
                </div>
                <input
                  id="fit-chest"
                  type="range"
                  min={unit === 'metric' ? 78 : 31}
                  max={unit === 'metric' ? 126 : 50}
                  step={unit === 'metric' ? 1 : 0.5}
                  value={unit === 'metric' ? chestCm : cmToInches(chestCm)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setChestCm(unit === 'metric' ? val : inchesToCm(val));
                  }}
                  className="moises-fit-finder__range"
                />
              </div>

              <div className="moises-fit-finder__field">
                <div className="moises-fit-finder__label-row">
                  <label htmlFor="fit-waist">Natural Waist</label>
                  <span className="tabular-nums">{displayLength(waistCm)}</span>
                </div>
                <input
                  id="fit-waist"
                  type="range"
                  min={unit === 'metric' ? 58 : 23}
                  max={unit === 'metric' ? 114 : 45}
                  step={unit === 'metric' ? 1 : 0.5}
                  value={unit === 'metric' ? waistCm : cmToInches(waistCm)}
                  onChange={(e) => {
                    const val = Number(e.target.value);
                    setWaistCm(unit === 'metric' ? val : inchesToCm(val));
                  }}
                  className="moises-fit-finder__range"
                />
              </div>

              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Garment Silhouette</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Garment silhouette">
                  {[
                    { id: 'tailoring', label: 'Tops & Suiting' },
                    { id: 'dress', label: 'Dresses & Sarees' },
                    { id: 'trousers', label: 'Trousers & Co-ords' },
                    { id: 'outerwear', label: 'Coats & Jackets' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={garmentType === item.id}
                      onClick={() => setGarmentType(item.id)}
                      className={`moises-fit-finder__choice ${garmentType === item.id ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Fit Preference</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Fit preference">
                  {[
                    { id: 'tailored', label: 'Tailored' },
                    { id: 'true', label: 'True to Size' },
                    { id: 'relaxed', label: 'Relaxed Drape' },
                  ].map((pref) => (
                    <button
                      key={pref.id}
                      type="button"
                      aria-pressed={fitPreference === pref.id}
                      onClick={() => setFitPreference(pref.id)}
                      className={`moises-fit-finder__choice ${fitPreference === pref.id ? 'is-active' : ''}`}
                    >
                      {pref.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Apparel Recommendation Card */}
            <div className="moises-fit-finder__result">
              <div className="moises-fit-finder__result-meta">
                <span>Recommended Size</span>
                <span aria-hidden="true">·</span>
                <span>{apparelResult.confidence}</span>
              </div>

              <div className="moises-fit-finder__result-size-row">
                <strong className="moises-fit-finder__size-hero">{apparelResult.recommendedSize}</strong>
                {onApplySize && currentSize === apparelResult.recommendedSize && (
                  <span className="moises-fit-finder__matched-note">Currently selected</span>
                )}
              </div>

              <p className="moises-fit-finder__result-note">{apparelResult.note}</p>

              <dl className="moises-fit-finder__specs">
                <div>
                  <dt>Garment Chest</dt>
                  <dd className="tabular-nums">{displayLength(apparelResult.garmentChestCm)}</dd>
                </div>
                <div>
                  <dt>Shoulder Width</dt>
                  <dd className="tabular-nums">{displayLength(apparelResult.garmentShoulderCm)}</dd>
                </div>
                <div>
                  <dt>Alternate Option</dt>
                  <dd>{apparelResult.alternateSize}</dd>
                </div>
              </dl>

              <div className="moises-fit-finder__result-actions">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={handleApplyRecommendedSize}
                  leftIcon={onApplySize ? <Check size={15} /> : undefined}
                  rightIcon={!onApplySize ? <ArrowRight size={15} /> : undefined}
                >
                  {onApplySize
                    ? `Apply Size ${apparelResult.recommendedSize}`
                    : `Shop Size ${apparelResult.recommendedSize} Edit`}
                </Button>

                <button
                  type="button"
                  onClick={() => setShowChart((prev) => !prev)}
                  className="moises-fit-finder__chart-toggle"
                >
                  <TableProperties size={14} aria-hidden="true" />
                  <span>{showChart ? 'Hide Size Chart' : 'View Full Size Chart'}</span>
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="moises-fit-finder__grid">
            {/* Left: Beauty Preferences */}
            <div className="moises-fit-finder__controls">
              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Skin Profile</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Skin profile">
                  {[
                    { id: 'dry', label: 'Dry & Dehydrated' },
                    { id: 'balanced', label: 'Combination / Normal' },
                    { id: 'oily', label: 'Oily / Blemish-Prone' },
                    { id: 'sensitive', label: 'Sensitive Barrier' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={skinType === item.id}
                      onClick={() => setSkinType(item.id)}
                      className={`moises-fit-finder__choice ${skinType === item.id ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Application Cadence</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Application cadence">
                  {[
                    { id: 'twice', label: 'AM & PM (2× Daily)' },
                    { id: 'daily', label: 'Once Daily (1× Daily)' },
                    { id: 'weekly', label: '2–3× Weekly Ritual' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={frequency === item.id}
                      onClick={() => setFrequency(item.id)}
                      className={`moises-fit-finder__choice ${frequency === item.id ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Bottle Volume Horizon</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Bottle volume horizon">
                  {[
                    { id: 'travel', label: 'Discovery / Travel' },
                    { id: 'standard', label: 'Standard Retail Bottle' },
                    { id: 'ritual', label: 'Extended Value / Duo' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={horizon === item.id}
                      onClick={() => setHorizon(item.id)}
                      className={`moises-fit-finder__choice ${horizon === item.id ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="moises-fit-finder__option-block">
                <span className="moises-fit-finder__option-title">Climate & Environment</span>
                <div className="moises-fit-finder__chips" role="group" aria-label="Climate">
                  {[
                    { id: 'humid', label: 'Humid / Warm' },
                    { id: 'temperate', label: 'Mild / Indoor AC' },
                    { id: 'dry', label: 'Dry / Winter' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={climate === item.id}
                      onClick={() => setClimate(item.id)}
                      className={`moises-fit-finder__choice ${climate === item.id ? 'is-active' : ''}`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Right: Live Beauty Size & Routine Recommendation */}
            <div className="moises-fit-finder__result">
              <div className="moises-fit-finder__result-meta">
                <span>Optimal Beauty Size</span>
                <span aria-hidden="true">·</span>
                <span className="tabular-nums">{beautyResult.durationEstimate}</span>
              </div>

              <h4 className="moises-fit-finder__beauty-title">{beautyResult.recommendedEdition}</h4>
              <p className="moises-fit-finder__result-note">{beautyResult.dosageGuide}</p>

              <dl className="moises-fit-finder__specs">
                <div>
                  <dt>Ideal Volume</dt>
                  <dd className="tabular-nums">{beautyResult.volumeRange}</dd>
                </div>
                <div>
                  <dt>Estimated Supply</dt>
                  <dd className="tabular-nums">{beautyResult.durationEstimate}</dd>
                </div>
              </dl>

              <p className="moises-fit-finder__tip">{beautyResult.ritualTip}</p>

              <div className="moises-fit-finder__result-actions">
                <Button
                  variant="primary"
                  size="md"
                  fullWidth
                  onClick={() => {
                    onClose();
                    if (!onApplySize) navigate('/beauty');
                  }}
                  rightIcon={!onApplySize ? <ArrowRight size={15} /> : undefined}
                >
                  {onApplySize ? 'Continue with Standard Size' : 'Explore Beauty Formulations'}
                </Button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'clothing' && showChart && (
          <div className="moises-fit-finder__table-wrap">
            <table className="moises-fit-finder__table">
              <thead>
                <tr>
                  <th>Size</th>
                  <th>Chest / Bust</th>
                  <th>Waist</th>
                  <th>Height</th>
                  <th>Weight</th>
                </tr>
              </thead>
              <tbody>
                {APPAREL_SIZE_CHART.map((row) => {
                  const isMatch = row.size === apparelResult.recommendedSize;
                  return (
                    <tr key={row.size} className={isMatch ? 'is-highlighted' : ''}>
                      <td>
                        <strong>{row.size}</strong>
                      </td>
                      <td className="tabular-nums">
                        {unit === 'metric'
                          ? `${row.chestCm[0]}–${row.chestCm[1]} cm`
                          : `${cmToInches(row.chestCm[0])}–${cmToInches(row.chestCm[1])} in`}
                      </td>
                      <td className="tabular-nums">
                        {unit === 'metric'
                          ? `${row.waistCm[0]}–${row.waistCm[1]} cm`
                          : `${cmToInches(row.waistCm[0])}–${cmToInches(row.waistCm[1])} in`}
                      </td>
                      <td className="tabular-nums">
                        {unit === 'metric'
                          ? `${row.heightCm[0]}–${row.heightCm[1]} cm`
                          : `${cmToInches(row.heightCm[0])}–${cmToInches(row.heightCm[1])} in`}
                      </td>
                      <td className="tabular-nums">
                        {unit === 'metric'
                          ? `${row.weightKg[0]}–${row.weightKg[1]} kg`
                          : `${kgToLbs(row.weightKg[0])}–${kgToLbs(row.weightKg[1])} lbs`}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </Modal>
  );
}

export default SizeAndFitModal;
