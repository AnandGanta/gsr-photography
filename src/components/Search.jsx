
import { Search as SearchIcon, X } from 'lucide-react'

const categories = ['All', 'Weddings', 'Events', 'Portraits']

function Search({
  category,
  onCategoryChange,
  query,
  onQueryChange,
}) {
  return (
    <div className="search-section">
      <div className="search-heading">
        <p className="section-eyebrow">
          02 / EXPLORE THE COLLECTION
        </p>

        <h2>
          Find your <em>moments.</em>
        </h2>

        <p>
          Search through captured stories using keywords or explore
          photographs by category.
        </p>
      </div>

      <div className="search-controls">

        {/* Search Input */}
        <div className="search-input-wrapper">
          <SearchIcon size={19} />

          <input
            id="photo-search-input"
            type="text"
            placeholder="Search weddings, birthdays, portraits..."
            value={query}
            onChange={(event) =>
              onQueryChange(event.target.value)
            }
            aria-label="Search photographs"
          />

          {query && (
            <button
              type="button"
              className="search-clear"
              onClick={() => onQueryChange('')}
              aria-label="Clear search"
            >
              <X size={17} />
            </button>
          )}
        </div>

        {/* Category Filters */}
        <div className="search-categories">
          {categories.map((item) => (
            <button
              key={item}
              type="button"
              className={
                category === item
                  ? 'search-category active'
                  : 'search-category'
              }
              onClick={() => onCategoryChange(item)}
            >
              {item}
            </button>
          ))}
        </div>

      </div>
    </div>
  )
}

export default Search
