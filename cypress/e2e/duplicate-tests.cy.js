// TestPlanId = 12345
// TestSuiteId = 67890
// AreaPath = 'MyProject\\MyArea'

describe('Duplicate Test Names', () => {
  it('Duplicate test name', { tags: ['tag1', 'tag2'] }, () => {
    cy.log('This is the first test with a duplicate name');
    expect(true).to.be.true;
  });

  it('Duplicate test name', { tags: ['tag3', 'tag4'] }, () => {
    cy.log('This is the second test with a duplicate name');
    expect(true).to.be.true;
  });

  it('Duplicate test name', { tags: ['tag5', 'tag6'] }, () => {
    cy.log('This is the third test with a duplicate name');
    expect(true).to.be.true;
  });

  it('Unique test name', { tags: ['tag7', 'tag8'] }, () => {
    cy.log('This is a test with a unique name');
    expect(true).to.be.true;
  });
});