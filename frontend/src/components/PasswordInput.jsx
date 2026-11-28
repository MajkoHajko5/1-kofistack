import { useState } from 'react';
import { InputText } from 'primereact/inputtext';


export default function PasswordInput({ id, value, onChange, placeholder, autoComplete, invalid }) {
    const [show, setShow] = useState(false);

    return (
        <span className="sf-input sf-input--password">
      <i className="pi pi-lock sf-input__icon" />
      <InputText
          id={id}
          type={show ? 'text' : 'password'}
          value={value}
          onChange={onChange}
          placeholder={placeholder}
          autoComplete={autoComplete}
          invalid={invalid}
          className="w-full"
      />
      <button
          type="button"
          className="sf-input__eye"
          onClick={() => setShow(!show)}
          aria-label={show ? 'Skryť heslo' : 'Zobraziť heslo'}
      >
        <i className={show ? 'pi pi-eye-slash' : 'pi pi-eye'} />
      </button>
    </span>
    );
}