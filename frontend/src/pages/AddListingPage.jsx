
import { useState } from "react";
import "../styles/listing.css";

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

function AddListingPage() {
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    subCity: "",
    neighborhood: "",
    propertyType: "",
    price: "",
    bedrooms: "",
    bathrooms: "",
    area: "",
    furnished: "",
    contact: "",
  });

  const [errors, setErrors] = useState({});

  function handleChange(event) {
    const { name, value } = event.target;

    setFormData((previousData) => ({
      ...previousData,
      [name]: value,
    }));
  }

  function validateForm() {
    const newErrors = {};

    if (!formData.title.trim()) {
      newErrors.title = "Property title is required.";
    }

    if (!formData.description.trim()) {
      newErrors.description = "Description is required.";
    }

    if (!formData.subCity) {
      newErrors.subCity = "Please select a sub-city.";
    }

    if (!formData.neighborhood.trim()) {
      newErrors.neighborhood = "Neighborhood is required.";
    }

    if (!formData.propertyType) {
      newErrors.propertyType = "Please select a property type.";
    }

    const price = Number(formData.price);

    if (
      formData.price === "" ||
      !Number.isInteger(price) ||
      price <= 0 ||
      price >= 10000000
    ) {
      newErrors.price =
        "Price must be a whole ETB amount between 1 and 9,999,999.";
    }

    if (
      formData.bedrooms === "" ||
      !Number.isInteger(Number(formData.bedrooms)) ||
      Number(formData.bedrooms) < 0
    ) {
      newErrors.bedrooms = "Enter a valid bedroom count.";
    }

    if (
      formData.bathrooms === "" ||
      !Number.isInteger(Number(formData.bathrooms)) ||
      Number(formData.bathrooms) < 0
    ) {
      newErrors.bathrooms = "Enter a valid bathroom count.";
    }

    if (
      formData.area === "" ||
      !Number.isFinite(Number(formData.area)) ||
      Number(formData.area) <= 0
    ) {
      newErrors.area = "Area must be greater than zero.";
    }

    if (!formData.furnished) {
      newErrors.furnished = "Please select an option.";
    }

    if (!formData.contact.trim()) {
      newErrors.contact = "Contact information is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  }

  function handleSubmit(event) {
    event.preventDefault();

    if (validateForm()) {
      alert("Your property information is valid!");
      console.log("Property information:", formData);
    }
  }

  return (
    <main className="listing-page">
      <h1>Add a Property</h1>
      <p>Enter your property details below.</p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="title">Property Title</label>
          <input
            id="title"
            name="title"
            value={formData.title}
            onChange={handleChange}
          />
          {errors.title && <p className="error">{errors.title}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            name="description"
            value={formData.description}
            onChange={handleChange}
          />
          {errors.description && (
            <p className="error">{errors.description}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="subCity">Sub-city</label>
          <select
            id="subCity"
            name="subCity"
            value={formData.subCity}
            onChange={handleChange}
          >
            <option value="">Select a sub-city</option>
            {subCities.map((city) => (
              <option key={city} value={city}>
                {city}
              </option>
            ))}
          </select>
          {errors.subCity && <p className="error">{errors.subCity}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="neighborhood">Neighborhood</label>
          <input
            id="neighborhood"
            name="neighborhood"
            value={formData.neighborhood}
            onChange={handleChange}
          />
          {errors.neighborhood && (
            <p className="error">{errors.neighborhood}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="propertyType">Property Type</label>
          <select
            id="propertyType"
            name="propertyType"
            value={formData.propertyType}
            onChange={handleChange}
          >
            <option value="">Select property type</option>
            <option value="Apartment">Apartment</option>
            <option value="House">House</option>
            <option value="Villa">Villa</option>
            <option value="Studio">Studio</option>
            <option value="Commercial">Commercial</option>
          </select>
          {errors.propertyType && (
            <p className="error">{errors.propertyType}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="price">Price (ETB)</label>
          <input
            id="price"
            type="number"
            min="1"
            max="9999999"
            step="1"
            name="price"
            value={formData.price}
            onChange={handleChange}
          />
          {errors.price && <p className="error">{errors.price}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="bedrooms">Bedrooms</label>
          <input
            id="bedrooms"
            type="number"
            min="0"
            step="1"
            name="bedrooms"
            value={formData.bedrooms}
            onChange={handleChange}
          />
          {errors.bedrooms && <p className="error">{errors.bedrooms}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="bathrooms">Bathrooms</label>
          <input
            id="bathrooms"
            type="number"
            min="0"
            step="1"
            name="bathrooms"
            value={formData.bathrooms}
            onChange={handleChange}
          />
          {errors.bathrooms && <p className="error">{errors.bathrooms}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="area">Area (m²)</label>
          <input
            id="area"
            type="number"
            min="0"
            step="any"
            name="area"
            value={formData.area}
            onChange={handleChange}
          />
          {errors.area && <p className="error">{errors.area}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="furnished">Furnished</label>
          <select
            id="furnished"
            name="furnished"
            value={formData.furnished}
            onChange={handleChange}
          >
            <option value="">Select an option</option>
            <option value="Yes">Yes</option>
            <option value="No">No</option>
          </select>
          {errors.furnished && <p className="error">{errors.furnished}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="contact">Contact Information</label>
          <input
            id="contact"
            name="contact"
            value={formData.contact}
            onChange={handleChange}
          />
          {errors.contact && <p className="error">{errors.contact}</p>}
        </div>

        <button type="submit">Submit Property</button>
      </form>
    </main>
  );
}

export default AddListingPage;
