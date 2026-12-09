const searchInput = document.getElementById( 'searchInput' );
const searchClear = document.getElementById( 'searchClear' );
const filterPills = document.querySelectorAll( '.filter-pill' );
const cards = document.querySelectorAll( '.cert-card' );
const emptyState = document.getElementById( 'emptyState' );

let currentCategory = 'all';
let searchQuery = '';

const filterCards = () => {
  let visibleCount = 0;
  const q = searchQuery.toLowerCase().trim();

  cards.forEach( card => {
    const categories = ( card.dataset.category || '' ).toLowerCase();
    const tags = ( card.dataset.tags || '' ).toLowerCase();
    const title = card.querySelector( '.card-title' ).textContent.toLowerCase();
    const desc = card.querySelector( '.card-desc' ).textContent.toLowerCase();
    const provider = card.querySelector( '.card-provider' ).textContent.toLowerCase();

    const matchesCategory = currentCategory === 'all' || categories.includes( currentCategory );
    const matchesSearch = !q ||
      title.includes( q ) ||
      desc.includes( q ) ||
      tags.includes( q ) ||
      provider.includes( q );

    if ( matchesCategory && matchesSearch ) {
      card.style.display = 'flex';
      visibleCount++;
    } else {
      card.style.display = 'none';
    }
  } );

  if ( visibleCount === 0 ) {
    emptyState.classList.add( 'visible' );
  } else {
    emptyState.classList.remove( 'visible' );
  }
};

// Category filter buttons
filterPills.forEach( pill => {
  pill.addEventListener( 'click', () => {
    filterPills.forEach( p => {
      const isActive = p === pill;
      p.classList.toggle( 'active', isActive );
      p.setAttribute( 'aria-pressed', String( isActive ) );
    } );
    currentCategory = pill.dataset.filter || 'all';
    filterCards();
  } );
} );

// Search input
searchInput.addEventListener( 'input', ( e ) => {
  searchQuery = e.target.value;
  searchClear.style.display = searchQuery ? 'block' : 'none';
  filterCards();
} );

// Clear search
searchClear.addEventListener( 'click', () => {
  searchInput.value = '';
  searchQuery = '';
  searchClear.style.display = 'none';
  searchInput.focus();
  filterCards();
} );
