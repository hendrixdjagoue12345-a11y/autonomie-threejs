const getElement = (id) => document.getElementById(id);
const dialog = getElement('overlay');

getElement('launch').addEventListener('click', () => {
  getElement('dialog-tag').textContent = 'TEST INTERFACE';
  getElement('dialog-title').textContent = 'Prêt à plonger';
  getElement('dialog-body').textContent = 'Le DOM répond.';
  getElement('dialog-main').textContent = 'Fermer';
  getElement('dialog-main').onclick = () => dialog.close();
  getElement('dialog-alt').hidden = true;
  dialog.showModal();
});
