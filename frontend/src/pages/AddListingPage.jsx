
import { useState } from "react";
import "../styles/listing.css";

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

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));

    setErrors((previous) => ({
      ...previous,
      [name]: "",
    }));
  };

  const validateForm = () => {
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
      !formData.price ||
      !Number.isInteger(price) ||
      price <= 0 ||
      price >= 10000000
    ) {
      newErrors.price =
        "Price must be a whole number greater than 0 and less than 10,000,000 ETB.";
    }

    if (!formData.bedrooms || Number(formData.bedrooms) < 0) {
      newErrors.bedrooms = "Please enter the number of bedrooms.";
    }

    if (!formData.bathrooms || Number(formData.bathrooms) < 0) {
      newErrors.bathrooms = "Please enter the number of bathrooms.";
    }

    if (!formData.area || Number(formData.area) <= 0) {
      newErrors.area = "Please enter a valid area.";
    }

    if (!formData.furnished) {
      newErrors.furnished = "Please select a furnishing option.";
    }

    if (!formData.contact.trim()) {
      newErrors.contact = "Contact information is required.";
    }

    setErrors(newErrors);

    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();

    if (!validateForm()) {
      return;
    }

    alert("Your property information is valid!");
    console.log("Property information:", formData);
  };

  return (
    <div className="listing-page">
      <h1>Add a Property</h1>

      <p>Enter your property details below.</p>

      <form onSubmit={handleSubmit} noValidate>
        <div className="form-group">
          <label htmlFor="title">Property Title</label>
          <input
            id="title"
            name="title"
            type="text"
            value={formData.title}
            onChange={handleChange}
            placeholder="Enter property title"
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
            placeholder="Describe your property"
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
            {subCities.map((subCity) => (
              <option key={subCity} value={subCity}>
                {subCity}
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
            type="text"
            value={formData.neighborhood}
            onChange={handleChange}
            placeholder="Enter neighborhood"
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
            <option value="Condominium">Condominium</option>
          </select>
          {errors.propertyType && (
            <p className="error">{errors.propertyType}</p>
          )}
        </div>

        <div className="form-group">
          <label htmlFor="price">Price (ETB)</label>
          <input
            id="price"
            name="price"
            type="number"
            min="1"
            max="9999999"
            step="1"
            value={formData.price}
            onChange={handleChange}
            placeholder="Enter price"
          />
          {errors.price && <p className="error">{errors.price}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="bedrooms">Bedrooms</label>
          <input
            id="bedrooms"
            name="bedrooms"
            type="number"
            min="0"
            value={formData.bedrooms}
            onChange={handleChange}
            placeholder="Number of bedrooms"
          />
          {errors.bedrooms && <p className="error">{errors.bedrooms}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="bathrooms">Bathrooms</label>
          <input
            id="bathrooms"
            name="bathrooms"
            type="number"
            min="0"
            value={formData.bathrooms}
            onChange={handleChange}
            placeholder="Number of bathrooms"
          />
          {errors.bathrooms && <p className="error">{errors.bathrooms}</p>}
        </div>

        <div className="form-group">
          <label htmlFor="area">Area (m²)</label>
          <input
            id="area"
            name="area"
            type="number"
            min="1"
            value={formData.area}
            onChange={handleChange}
            placeholder="Enter area"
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
            type="text"
            value={formData.contact}
            onChange={handleChange}
            placeholder="Enter your phone number or contact"
          />
          {errors.contact && <p className="error">{errors.contact}</p>}
        </div>

        <button type="submit">Submit Property</button>
      </form>
    </div>
  );
}

export default AddListingPage;
