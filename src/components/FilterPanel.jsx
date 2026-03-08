import { useState } from 'react';

const FILTER_TRANSITION = 'height 0.3s ease, opacity 0.2s ease';

export default function FilterPanel({
  isExpanded,
  onToggle,
  filters,
  onFiltersChange,
  buildingNames,
  resultCount,
}) {
  const {
    building,
    availability,
    minCapacity,
    maxDistance,
  } = filters;

  const setFilter = (key, value) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  return (
    <div
      className="filter-panel"
      role="region"
      aria-label="Filter study spots"
    >
      <button
        type="button"
        className="filter-toggle"
        onClick={onToggle}
        aria-expanded={isExpanded}
        aria-controls="filter-content"
        aria-label={isExpanded ? 'Collapse filters' : 'Expand filters'}
      >
        <span className="filter-toggle-text">
          Filters {resultCount !== null && <span className="filter-count">({resultCount} results)</span>}
        </span>
        <svg
          className={`filter-chevron ${isExpanded ? 'expanded' : ''}`}
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          aria-hidden
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
      <div
        id="filter-content"
        className="filter-content"
        style={{
          height: isExpanded ? 'auto' : 0,
          opacity: isExpanded ? 1 : 0,
          overflow: isExpanded ? 'visible' : 'hidden',
          transition: FILTER_TRANSITION,
        }}
      >
        <div className="filter-fields">
          <label htmlFor="filter-building" className="filter-label">
            Building
          </label>
          <select
            id="filter-building"
            value={building}
            onChange={(e) => setFilter('building', e.target.value)}
            aria-label="Filter by building"
          >
            <option value="">All buildings</option>
            {buildingNames.map((b) => (
              <option key={b} value={b}>{b}</option>
            ))}
          </select>

          <label htmlFor="filter-availability" className="filter-label">
            Availability
          </label>
          <select
            id="filter-availability"
            value={availability}
            onChange={(e) => setFilter('availability', e.target.value)}
            aria-label="Filter by availability"
          >
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="occupied">Occupied</option>
          </select>

          <label htmlFor="filter-min-capacity" className="filter-label">
            Min capacity
          </label>
          <input
            id="filter-min-capacity"
            type="number"
            min="0"
            max="500"
            value={minCapacity || ''}
            onChange={(e) => setFilter('minCapacity', e.target.value ? parseInt(e.target.value, 10) : null)}
            placeholder="Any"
            aria-label="Minimum room capacity"
          />

          <label htmlFor="filter-max-distance" className="filter-label">
            Max distance (m)
          </label>
          <input
            id="filter-max-distance"
            type="number"
            min="0"
            max="5000"
            step="50"
            value={maxDistance ?? ''}
            onChange={(e) => setFilter('maxDistance', e.target.value ? parseInt(e.target.value, 10) : null)}
            placeholder="Any"
            aria-label="Maximum distance in meters"
          />
        </div>
      </div>
    </div>
  );
}
