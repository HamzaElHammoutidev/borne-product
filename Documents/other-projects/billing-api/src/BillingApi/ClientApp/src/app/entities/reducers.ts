import customer from 'app/entities/customer/customer.reducer';
import invoice from 'app/entities/invoice/invoice.reducer';
import payment from 'app/entities/payment/payment.reducer';
import product from 'app/entities/product/product.reducer';
/* jhipster-needle-add-reducer-import - JHipster will add reducer here */

const entitiesReducers = {
  customer,
  invoice,
  payment,
  product,
  /* jhipster-needle-add-reducer-combine - JHipster will add reducer here */
};

export default entitiesReducers;
