import React from 'react'

const NavBar = () => {
  return (
    <div className='h-16 w-full bg-red shadow-md flex items-center justify-between px-4'>
      <div className='text-xl font-bold'>Modern Workspace</div>
      
        <div className='flex flex-1 items-center space-x-4'>
            <button className='bg-blue-500 text-white px-4 py-2 rounded'>Button 1</button>
            <button className='bg-blue-500 text-white px-4 py-2 rounded'>Button 2</button>
            <button className='bg-blue-500 text-white px-4 py-2 rounded'>Button 3</button>
        </div>
    </div>
  )
}

export default NavBar
