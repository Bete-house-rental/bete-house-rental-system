import { useMemo, useState } from "react";
import demoListings from "../features/search/demoListings";
import "../styles/home.css";

function HomePage() {
  const [filters, setFilters] = useState({
    subCity: "",
    neighborhood: "",
    minPrice: "",
    maxPrice: "",
    propertyType: "",
    bedrooms: "",
    bathrooms: "",
    minArea: "",
    maxArea: "",
    furnished: "",
  });

  const [sortBy, setSortBy] = useState("newest");
  const [currentPage, setCurrentPage] = useState(1);

  const listingsPerPage = 10;

  function updateFilter(event) {
    const { name, value } = event.target;

    setFilters((previousFilters) => ({
      ...previousFilters,
      [name]: value,
    }));

    setCurrentPage(1);
  }

  function clearFilters() {
    setFilters({
      subCity: "",
      neighborhood: "",
      minPrice: "",
      maxPrice: "",
      propertyType: "",
      bedrooms: "",
      bathrooms: "",
      minArea: "",
      maxArea: "",
      furnished: "",
    });

    setCurrentPage(1);
  }

  const filteredListings = useMemo(() => {
    let results = demoListings.filter((listing) => {
      // Only show verified Available and Reserved listings.
      if (!listing.verified) return false;

      if (
        listing.status !== "Available" &&
        listing.status !== "Reserved"
      ) {
        return false;
      }

      if (
        filters.subCity &&
        listing.subCity !== filters.subCity
      ) {
        return false;
      }

      if (
        filters.neighborhood &&
        !listing.neighborhood
          .toLowerCase()
          .includes(filters.neighborhood.toLowerCase())
      ) {
        return false;
      }

      if (
        filters.minPrice &&
        listing.price < Number(filters.minPrice)
      ) {
        return false;
      }

      if (
        filters.maxPrice &&
        listing.price > Number(filters.maxPrice)
      ) {
        return false;
      }

      if (
        filters.propertyType &&
        listing.propertyType !== filters.propertyType
      ) {
        return false;
      }

      if (
        filters.bedrooms &&
        listing.bedrooms < Number(filters.bedrooms)
      ) {
        return false;
      }

      if (
        filters.bathrooms &&
        listing.bathrooms < Number(filters.bathrooms)
      ) {
        return false;
      }

      if (
        filters.minArea &&
        listing.area < Number(filters.minArea)
      ) {
        return false;
      }

      if (
        filters.maxArea &&
        listing.area > Number(filters.maxArea)
      ) {
        return false;
      }

      if (
        filters.furnished &&
        String(listing.furnished) !== filters.furnished
      ) {
        return false;
      }

      return true;
    });

    if (sortBy === "price-low") {
      results.sort((a, b) => a.price - b.price);
    } else if (sortBy === "price-high") {
      results.sort((a, b) => b.price - a.price);
    } else {
      results.sort(
        (a, b) =>
          new Date(b.updatedAt) - new Date(a.updatedAt)
      );
    }

    return results;
  }, [filters, sortBy]);

  const totalPages = Math.ceil(
    filteredListings.length / listingsPerPage
  );

  const startIndex = (currentPage - 1) * listingsPerPage;

  const currentListings = filteredListings.slice(
    startIndex,
    startIndex + listingsPerPage
  );

  const subCities = [
    "Addis Ketema",
    "Akaky Kaliti",
    "Arada",
    "Bole",
    "Gullele",
    "Kirkos",
    "Kolfe Keranio",
    "Lideta",
    "Nifas Silk-Lafto",
    "Yeka",
  ];

  const propertyTypes = [
    ...new Set(demoListings.map((listing) => listing.propertyType)),
  ];

  return (
    <main className="home-page">
      <header className="home-header">
        <h1>Find Your Next Home</h1>
        <p>
          Search for houses and apartments available for rent.
        </p>
      </header>

      <p className="demo-notice">
        Demo listings: temporary sample data used for testing.
      </p>

      <div className="search-layout">
        <aside className="filter-panel">
          <div className="filter-heading">
            <h2>Filters</h2>

            <button
              type="button"
              className="clear-filters"
              onClick={clearFilters}
            >
              Clear all
            </button>
          </div>

          <div className="filter-group">
            <label htmlFor="subCity">Sub-city</label>

            <select
              id="subCity"
              name="subCity"
              value={filters.subCity}
              onChange={updateFilter}
            >
              <option value="">All sub-cities</option>

              {subCities.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="neighborhood">Neighborhood</label>

            <input
              id="neighborhood"
              name="neighborhood"
              type="text"
              placeholder="Enter neighborhood"
              value={filters.neighborhood}
              onChange={updateFilter}
            />
          </div>

          <div className="filter-group">
            <label>Price range (ETB)</label>

            <div className="price-range">
              <input
                name="minPrice"
                type="number"
                min="0"
                placeholder="Minimum"
                aria-label="Minimum price"
                value={filters.minPrice}
                onChange={updateFilter}
              />

              <input
                name="maxPrice"
                type="number"
                min="0"
                placeholder="Maximum"
                aria-label="Maximum price"
                value={filters.maxPrice}
                onChange={updateFilter}
              />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="propertyType">Property type</label>

            <select
              id="propertyType"
              name="propertyType"
              value={filters.propertyType}
              onChange={updateFilter}
            >
              <option value="">All types</option>

              {propertyTypes.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="bedrooms">Minimum bedrooms</label>

            <select
              id="bedrooms"
              name="bedrooms"
              value={filters.bedrooms}
              onChange={updateFilter}
            >
              <option value="">Any</option>
              {[1, 2, 3, 4, 5].map((number) => (
                <option key={number} value={number}>
                  {number}+
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label htmlFor="bathrooms">Minimum bathrooms</label>

            <select
              id="bathrooms"
              name="bathrooms"
              value={filters.bathrooms}
              onChange={updateFilter}
            >
              <option value="">Any</option>
              {[1, 2, 3, 4].map((number) => (
                <option key={number} value={number}>
                  {number}+
                </option>
              ))}
            </select>
          </div>

          <div className="filter-group">
            <label>Area (m²)</label>

            <div className="price-range">
              <input
                name="minArea"
                type="number"
                min="0"
                placeholder="Minimum"
                aria-label="Minimum area"
                value={filters.minArea}
                onChange={updateFilter}
              />

              <input
                name="maxArea"
                type="number"
                min="0"
                placeholder="Maximum"
                aria-label="Maximum area"
                value={filters.maxArea}
                onChange={updateFilter}
              />
            </div>
          </div>

          <div className="filter-group">
            <label htmlFor="furnished">Furnished</label>

            <select
              id="furnished"
              name="furnished"
              value={filters.furnished}
              onChange={updateFilter}
            >
              <option value="">Any</option>
              <option value="true">Yes</option>
              <option value="false">No</option>
            </select>
          </div>
        </aside>

        <section className="results-section">
          <div className="results-top">
            <p>
              Showing <strong>{filteredListings.length}</strong> properties
            </p>

            <div className="sort-control">
              <label htmlFor="sortBy">Sort by:</label>

              <select
                id="sortBy"
                value={sortBy}
                onChange={(event) => {
                  setSortBy(event.target.value);
                  setCurrentPage(1);
                }}
              >
                <option value="newest">Newest updated</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
              </select>
            </div>
          </div>

          {currentListings.length > 0 ? (
            <>
              <div className="property-grid">
                {currentListings.map((listing) => (
                  <article
                    className="property-card"
                    key={listing.id}
                  >
                    <div className="property-card-content">
                      <div className="property-card-heading">
                        <h3>{listing.title}</h3>

                        <span
                          className={`property-status ${listing.status === "Reserved"
                            ? "reserved"
                            : "available"
                            }`}
                        >
                          {listing.status}
                        </span>
                      </div>

                      <p className="property-location">
                        {listing.neighborhood}, {listing.subCity}
                      </p>

                      <p className="property-price">
                        {listing.price.toLocaleString()} ETB
                      </p>

                      <div className="property-details">
                        <span>{listing.propertyType}</span>
                        <span>{listing.bedrooms} bedrooms</span>
                        <span>{listing.bathrooms} bathrooms</span>
                        <span>{listing.area} m²</span>
                        <span>
                          {listing.furnished ? "Furnished" : "Unfurnished"}
                        </span>
                      </div>

                      <p className="verified-label">
                        Verified listing
                      </p>

                      <p className="property-updated">
                        Updated:{" "}
                        {new Date(listing.updatedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <nav
                  className="pagination"
                  aria-label="Property pages"
                >
                  <button
                    type="button"
                    disabled={currentPage === 1}
                    onClick={() =>
                      setCurrentPage((page) => page - 1)
                    }
                  >
                    Previous
                  </button>

                  <span>
                    Page {currentPage} of {totalPages}
                  </span>

                  <button
                    type="button"
                    disabled={currentPage === totalPages}
                    onClick={() =>
                      setCurrentPage((page) => page + 1)
                    }
                  >
                    Next
                  </button>
                </nav>
              )}
            </>
          ) : (
            <div className="empty-state">
              <h2>No houses found</h2>

              <p>
                We couldn't find properties matching your filters.
                Try changing your search or clearing the filters.
              </p>

              <button
                type="button"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

export default HomePage;